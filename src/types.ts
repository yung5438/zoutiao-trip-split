export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'lodging'
  | 'ticket'
  | 'shopping'
  | 'other';

export type SplitType = 'equal' | 'custom';

export const POOL_PAYER_ID = '__POOL__';

export interface Member {
  id: string;
  name: string;
  color: string;
}

export interface ReceiptItem {
  name: string;
  qty: number;
  price: number;
}

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  /** 1 unit of `currency` = `rateToBase` units of trip.baseCurrency */
  rateToBase: number;
  /** Either a member.id or POOL_PAYER_ID */
  payerId: string;
  splitType: SplitType;
  /** Used when splitType === 'equal' */
  participantIds: string[];
  /** Used when splitType === 'custom' (values in original expense currency) */
  customSplits?: Record<string, number>;
  date: string; // YYYY-MM-DD
  note?: string;
  /** Optional invoice / receipt number for duplicate detection */
  receiptNo?: string;
  /** Optional parsed receipt line items (capped at 20 items) */
  receiptItems?: ReceiptItem[];
  createdAt: number;
}

export interface PoolContribution {
  id: string;
  memberId: string;
  amount: number;
  currency: string;
  rateToBase: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: number;
}

export interface Trip {
  id: string;
  name: string;
  destination?: string;
  startDate?: string;
  endDate?: string;
  /** Default local currency for quick expense entry (e.g., JPY, VND, TWD) */
  localCurrency?: string;
  /** Settlement base currency (default: TWD) */
  baseCurrency: string;
  /** Cached / user-locked rates: 1 unit of key currency -> baseCurrency */
  exchangeRates: Record<string, number>;
  ratesUpdatedAt?: number;
  members: Member[];
  poolEnabled: boolean;
  poolCustodianId?: string;
  poolContributions: PoolContribution[];
  expenses: Expense[];
  /** Keys of settled transfers: `${fromId}->${toId}:${amount}` */
  settledTransferKeys: string[];
  createdAt: number;
  updatedAt?: number;
  /** True when synced to Firebase Firestore for live multi-user viewing & co-editing */
  isShared?: boolean;
  /** Anonymous Firebase UID of the trip creator (owner) */
  ownerUid?: string;
  /** Plan A permission toggle controlled by owner: 'view' (default) or 'edit' */
  guestPermission?: 'view' | 'edit';
}

export interface MemberSummary {
  memberId: string;
  name: string;
  color: string;
  /** Direct expenses paid out-of-pocket by this member (in base currency) */
  directPaid: number;
  /** Total contributed to the common pool (in base currency) */
  poolContributed: number;
  /** Total cash put into the trip (directPaid + poolContributed) */
  totalPaid: number;
  /** Fair share of all trip expenses (in base currency) */
  totalShare: number;
  /** Remaining pool cash currently held by this member (non-zero only for custodian) */
  poolRemainingHeld: number;
  /** Positive = should receive money; Negative = should pay money */
  netBalance: number;
}

export interface Transfer {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number;
  key: string;
}

export interface CategorySummary {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
  count: number;
}

export interface SettlementReport {
  baseCurrency: string;
  totalExpenses: number;
  poolTotalContributed: number;
  poolTotalSpent: number;
  poolRemaining: number;
  poolCustodianId?: string;
  memberSummaries: MemberSummary[];
  transfers: Transfer[];
  categorySummaries: CategorySummary[];
}
