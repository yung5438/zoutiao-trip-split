import {
  CategorySummary,
  Expense,
  ExpenseCategory,
  MemberSummary,
  POOL_PAYER_ID,
  SettlementReport,
  Transfer,
  Trip,
} from '../types';
import { getCurrencyInfo } from '../constants/currencies';

function roundToScale(value: number, scale: number): number {
  return Math.round(value * scale) / scale;
}

/**
 * Computes per-member share of an expense in base currency.
 */
export function computeExpenseSharesInBase(
  expense: Expense,
  validMemberIds: Set<string>
): Record<string, number> {
  const baseTotal = expense.amount * expense.rateToBase;
  const shares: Record<string, number> = {};

  if (expense.splitType === 'custom' && expense.customSplits) {
    const entries = Object.entries(expense.customSplits).filter(
      ([id, val]) => validMemberIds.has(id) && val > 0
    );
    const customSum = entries.reduce((acc, [, v]) => acc + v, 0);
    if (customSum > 0) {
      for (const [id, val] of entries) {
        shares[id] = (val / customSum) * baseTotal;
      }
      return shares;
    }
  }

  // Default: AA equal split among selected participants
  const activeParticipants = expense.participantIds.filter((id) => validMemberIds.has(id));
  const targetIds = activeParticipants.length > 0 ? activeParticipants : Array.from(validMemberIds);
  if (targetIds.length === 0) return shares;

  const perPerson = baseTotal / targetIds.length;
  for (const id of targetIds) {
    shares[id] = perPerson;
  }
  return shares;
}

/**
 * Calculates full trip settlement report including:
 * - Multi-currency conversion to trip.baseCurrency
 * - AA equal split (and custom split if used)
 * - Common Fund (公費池) contributions, spending, and custodian remainder adjustment
 * - Penny/rounding reconciliation so sum(netBalances) === 0 strictly
 * - Greedy Min-Cash-Flow algorithm producing at most N-1 transfers
 */
export function calculateSettlement(trip: Trip): SettlementReport {
  const baseInfo = getCurrencyInfo(trip.baseCurrency);
  const scale = Math.pow(10, baseInfo.decimals);
  const validMemberIds = new Set(trip.members.map((m) => m.id));

  const directPaidMap: Record<string, number> = {};
  const poolContribMap: Record<string, number> = {};
  const shareMap: Record<string, number> = {};

  for (const m of trip.members) {
    directPaidMap[m.id] = 0;
    poolContribMap[m.id] = 0;
    shareMap[m.id] = 0;
  }

  // 1. Common pool contributions
  let poolTotalContributed = 0;
  if (trip.poolEnabled) {
    for (const c of trip.poolContributions) {
      if (!validMemberIds.has(c.memberId)) continue;
      const baseAmt = c.amount * c.rateToBase;
      poolContribMap[c.memberId] += baseAmt;
      poolTotalContributed += baseAmt;
    }
  }

  // 2. Expenses & category aggregation
  let totalExpenses = 0;
  let poolTotalSpent = 0;
  const categoryTotals: Record<ExpenseCategory, { amount: number; count: number }> = {
    food: { amount: 0, count: 0 },
    transport: { amount: 0, count: 0 },
    lodging: { amount: 0, count: 0 },
    ticket: { amount: 0, count: 0 },
    shopping: { amount: 0, count: 0 },
    other: { amount: 0, count: 0 },
  };

  for (const exp of trip.expenses) {
    const baseAmt = exp.amount * exp.rateToBase;
    totalExpenses += baseAmt;

    const catBucket = categoryTotals[exp.category] ?? categoryTotals.other;
    catBucket.amount += baseAmt;
    catBucket.count += 1;

    if (exp.payerId === POOL_PAYER_ID) {
      poolTotalSpent += baseAmt;
    } else if (validMemberIds.has(exp.payerId)) {
      directPaidMap[exp.payerId] += baseAmt;
    }

    const shares = computeExpenseSharesInBase(exp, validMemberIds);
    for (const [mid, shareAmt] of Object.entries(shares)) {
      shareMap[mid] = (shareMap[mid] ?? 0) + shareAmt;
    }
  }

  // 3. Determine pool custodian (defaults to first member if pool is active or used)
  const hasPoolActivity = trip.poolEnabled || poolTotalSpent > 0 || poolTotalContributed > 0;
  const custodianId = hasPoolActivity
    ? trip.poolCustodianId && validMemberIds.has(trip.poolCustodianId)
      ? trip.poolCustodianId
      : trip.members[0]?.id
    : undefined;

  const poolRemaining = poolTotalContributed - poolTotalSpent;

  // 4. Compute raw net balances per member
  // net_i = (directPaid_i + poolContrib_i) - share_i - (i === custodian ? poolRemaining : 0)
  const rawSummaries = trip.members.map((m) => {
    const directPaid = directPaidMap[m.id] ?? 0;
    const poolContributed = poolContribMap[m.id] ?? 0;
    const totalPaid = directPaid + poolContributed;
    const totalShare = shareMap[m.id] ?? 0;
    const poolRemainingHeld = m.id === custodianId ? poolRemaining : 0;
    const rawNet = totalPaid - totalShare - poolRemainingHeld;

    return {
      memberId: m.id,
      name: m.name,
      color: m.color,
      directPaid: roundToScale(directPaid, scale),
      poolContributed: roundToScale(poolContributed, scale),
      totalPaid: roundToScale(totalPaid, scale),
      totalShare: roundToScale(totalShare, scale),
      poolRemainingHeld: roundToScale(poolRemainingHeld, scale),
      rawNet,
      netMinor: Math.round(rawNet * scale),
    };
  });

  // 5. Penny-level reconciliation so sum(netMinor) === 0 strictly
  if (rawSummaries.length > 0) {
    let diffMinor = rawSummaries.reduce((acc, s) => acc + s.netMinor, 0);
    if (diffMinor !== 0) {
      // Adjust members whose fractional rounding error was largest in the direction of diffMinor
      const sorted = [...rawSummaries].sort((a, b) => {
        const errA = a.netMinor - a.rawNet * scale;
        const errB = b.netMinor - b.rawNet * scale;
        return diffMinor > 0 ? errB - errA : errA - errB;
      });
      const step = diffMinor > 0 ? -1 : 1;
      let idx = 0;
      while (diffMinor !== 0) {
        sorted[idx % sorted.length].netMinor += step;
        diffMinor += step;
        idx += 1;
      }
    }
  }

  const memberSummaries: MemberSummary[] = rawSummaries.map((s) => ({
    memberId: s.memberId,
    name: s.name,
    color: s.color,
    directPaid: s.directPaid,
    poolContributed: s.poolContributed,
    totalPaid: s.totalPaid,
    totalShare: s.totalShare,
    poolRemainingHeld: s.poolRemainingHeld,
    netBalance: s.netMinor / scale,
  }));

  // 6. Greedy Min-Cash-Flow transfer matching (in minor units)
  const debtors = rawSummaries
    .filter((s) => s.netMinor < 0)
    .map((s) => ({ id: s.memberId, name: s.name, amount: -s.netMinor }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = rawSummaries
    .filter((s) => s.netMinor > 0)
    .map((s) => ({ id: s.memberId, name: s.name, amount: s.netMinor }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: Transfer[] = [];
  let di = 0;
  let ci = 0;

  while (di < debtors.length && ci < creditors.length) {
    const debtor = debtors[di];
    const creditor = creditors[ci];
    const settledMinor = Math.min(debtor.amount, creditor.amount);

    if (settledMinor > 0) {
      const amt = settledMinor / scale;
      transfers.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amount: amt,
        key: `${debtor.id}->${creditor.id}:${settledMinor}`,
      });
    }

    debtor.amount -= settledMinor;
    creditor.amount -= settledMinor;

    if (debtor.amount === 0) di += 1;
    if (creditor.amount === 0) ci += 1;
  }

  // 7. Category summary sorted descending
  const categorySummaries: CategorySummary[] = (
    Object.entries(categoryTotals) as [ExpenseCategory, { amount: number; count: number }][]
  )
    .filter(([, v]) => v.count > 0)
    .map(([category, v]) => ({
      category,
      amount: roundToScale(v.amount, scale),
      percentage: totalExpenses > 0 ? Math.round((v.amount / totalExpenses) * 1000) / 10 : 0,
      count: v.count,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    baseCurrency: trip.baseCurrency,
    totalExpenses: roundToScale(totalExpenses, scale),
    poolTotalContributed: roundToScale(poolTotalContributed, scale),
    poolTotalSpent: roundToScale(poolTotalSpent, scale),
    poolRemaining: roundToScale(poolRemaining, scale),
    poolCustodianId: custodianId,
    memberSummaries,
    transfers,
    categorySummaries,
  };
}
