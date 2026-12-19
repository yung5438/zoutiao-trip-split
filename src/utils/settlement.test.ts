import { describe, expect, it } from 'vitest';
import { calculateSettlement } from './settlement';
import { POOL_PAYER_ID, Trip } from '../types';

function makeBaseTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 't1',
    name: '測試旅程',
    baseCurrency: 'TWD',
    exchangeRates: { TWD: 1, JPY: 0.2, USD: 30 },
    members: [
      { id: 'a', name: 'A', color: '#000' },
      { id: 'b', name: 'B', color: '#111' },
      { id: 'c', name: 'C', color: '#222' },
    ],
    poolEnabled: false,
    poolContributions: [],
    expenses: [],
    settledTransferKeys: [],
    createdAt: 0,
    ...overrides,
  };
}

describe('calculateSettlement', () => {
  it('computes basic AA split with minimum transfers', () => {
    const trip = makeBaseTrip({
      expenses: [
        {
          id: 'e1',
          title: '吃飯',
          category: 'food',
          amount: 900,
          currency: 'TWD',
          rateToBase: 1,
          payerId: 'a',
          splitType: 'equal',
          participantIds: ['a', 'b', 'c'],
          date: '2026-01-01',
          createdAt: 1,
        },
        {
          id: 'e2',
          title: '交通',
          category: 'transport',
          amount: 600,
          currency: 'TWD',
          rateToBase: 1,
          payerId: 'b',
          splitType: 'equal',
          participantIds: ['a', 'b', 'c'],
          date: '2026-01-01',
          createdAt: 2,
        },
        {
          id: 'e3',
          title: '住宿',
          category: 'lodging',
          amount: 1500,
          currency: 'TWD',
          rateToBase: 1,
          payerId: 'c',
          splitType: 'equal',
          participantIds: ['a', 'b', 'c'],
          date: '2026-01-01',
          createdAt: 3,
        },
      ],
    });

    const report = calculateSettlement(trip);
    expect(report.totalExpenses).toBe(3000);
    expect(report.transfers).toHaveLength(2);
    expect(report.transfers).toEqual([
      expect.objectContaining({ fromId: 'b', toId: 'c', amount: 400 }),
      expect.objectContaining({ fromId: 'a', toId: 'c', amount: 100 }),
    ]);
  });

  it('handles multi-currency conversion and partial participant AA split', () => {
    const trip = makeBaseTrip({
      expenses: [
        {
          id: 'e1',
          title: '拉麵 (JPY)',
          category: 'food',
          amount: 5000, // 5000 * 0.2 = 1000 TWD, split among a & b -> 500 each
          currency: 'JPY',
          rateToBase: 0.2,
          payerId: 'a',
          splitType: 'equal',
          participantIds: ['a', 'b'],
          date: '2026-01-01',
          createdAt: 1,
        },
      ],
    });

    const report = calculateSettlement(trip);
    expect(report.totalExpenses).toBe(1000);
    expect(report.memberSummaries.find((m) => m.memberId === 'c')?.totalShare).toBe(0);
    expect(report.transfers).toEqual([
      expect.objectContaining({ fromId: 'b', toId: 'a', amount: 500 }),
    ]);
  });

  it('reconciles 1-dollar rounding remainder so net balances always sum to 0', () => {
    const trip = makeBaseTrip({
      expenses: [
        {
          id: 'e1',
          title: '100元三人分',
          category: 'other',
          amount: 100,
          currency: 'TWD',
          rateToBase: 1,
          payerId: 'a',
          splitType: 'equal',
          participantIds: ['a', 'b', 'c'],
          date: '2026-01-01',
          createdAt: 1,
        },
      ],
    });

    const report = calculateSettlement(trip);
    const sumNet = report.memberSummaries.reduce((acc, m) => acc + m.netBalance, 0);
    expect(sumNet).toBe(0);
    const totalTransferred = report.transfers.reduce((acc, t) => acc + t.amount, 0);
    expect(totalTransferred).toBe(report.memberSummaries.find((m) => m.memberId === 'a')?.netBalance);
  });

  it('accurately settles common pool with leftover cash and personal out-of-pocket expenses', () => {
    const trip = makeBaseTrip({
      poolEnabled: true,
      poolCustodianId: 'a',
      poolContributions: [
        { id: 'p1', memberId: 'a', amount: 1000, currency: 'TWD', rateToBase: 1, date: '2026-01-01', createdAt: 1 },
        { id: 'p2', memberId: 'b', amount: 1000, currency: 'TWD', rateToBase: 1, date: '2026-01-01', createdAt: 1 },
        { id: 'p3', memberId: 'c', amount: 1000, currency: 'TWD', rateToBase: 1, date: '2026-01-01', createdAt: 1 },
      ],
      expenses: [
        {
          id: 'e1',
          title: '公費吃晚餐',
          category: 'food',
          amount: 2400,
          currency: 'TWD',
          rateToBase: 1,
          payerId: POOL_PAYER_ID,
          splitType: 'equal',
          participantIds: ['a', 'b', 'c'],
          date: '2026-01-01',
          createdAt: 2,
        },
        {
          id: 'e2',
          title: 'B 先付計程車',
          category: 'transport',
          amount: 300,
          currency: 'TWD',
          rateToBase: 1,
          payerId: 'b',
          splitType: 'equal',
          participantIds: ['a', 'b', 'c'],
          date: '2026-01-01',
          createdAt: 3,
        },
      ],
    });

    const report = calculateSettlement(trip);
    expect(report.poolTotalContributed).toBe(3000);
    expect(report.poolTotalSpent).toBe(2400);
    expect(report.poolRemaining).toBe(600);
    // Total expense 2700 -> 900 each.
    // A holds 600 leftover pool cash -> A pays 400 to B and 100 to C, keeping 100 refund.
    expect(report.transfers).toEqual([
      expect.objectContaining({ fromId: 'a', toId: 'b', amount: 400 }),
      expect.objectContaining({ fromId: 'a', toId: 'c', amount: 100 }),
    ]);
  });
});
