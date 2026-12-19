import { Expense, POOL_PAYER_ID, Trip } from '../types';
import { MEMBER_COLORS, buildFallbackRates } from '../constants/currencies';

const STORAGE_KEY = 'tripsplit_aa_trips_v1';
const ACTIVE_TRIP_KEY = 'tripsplit_aa_active_trip_v1';
const THEME_KEY = 'tripsplit_aa_theme_v1';

export type ThemePreference = 'system' | 'light' | 'dark';

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createSampleTrip(): Trip {
  const m1 = { id: 'm_alice', name: '小美', color: MEMBER_COLORS[0] };
  const m2 = { id: 'm_bob', name: '阿明', color: MEMBER_COLORS[1] };
  const m3 = { id: 'm_carol', name: '小華', color: MEMBER_COLORS[2] };
  const rates = buildFallbackRates('TWD');
  const today = getTodayISO();

  const expenses: Expense[] = [
    {
      id: 'exp_demo_1',
      title: '東京成田機場特快車票',
      category: 'transport',
      amount: 9600,
      currency: 'JPY',
      rateToBase: rates.JPY,
      payerId: m1.id,
      splitType: 'equal',
      participantIds: [m1.id, m2.id, m3.id],
      date: today,
      note: '3 人來回套票',
      createdAt: Date.now() - 3600_000 * 5,
    },
    {
      id: 'exp_demo_2',
      title: '新宿一蘭拉麵晚餐',
      category: 'food',
      amount: 4200,
      currency: 'JPY',
      rateToBase: rates.JPY,
      payerId: POOL_PAYER_ID,
      splitType: 'equal',
      participantIds: [m1.id, m2.id, m3.id],
      date: today,
      note: '公費池現金支付',
      createdAt: Date.now() - 3600_000 * 3,
    },
    {
      id: 'exp_demo_3',
      title: '晴空塔觀景台門票',
      category: 'ticket',
      amount: 1400,
      currency: 'TWD',
      rateToBase: 1,
      payerId: m2.id,
      splitType: 'equal',
      participantIds: [m1.id, m2.id],
      date: today,
      note: '小華在樓下逛街沒上去',
      createdAt: Date.now() - 3600_000 * 1,
    },
  ];

  return {
    id: 'trip_demo_tokyo',
    name: '範例：東京五日自由行',
    destination: '日本東京',
    startDate: today,
    localCurrency: 'JPY',
    baseCurrency: 'TWD',
    exchangeRates: rates,
    members: [m1, m2, m3],
    poolEnabled: true,
    poolCustodianId: m1.id,
    poolContributions: [
      {
        id: 'pc_1',
        memberId: m1.id,
        amount: 10000,
        currency: 'JPY',
        rateToBase: rates.JPY,
        date: today,
        note: '出發前公費',
        createdAt: Date.now() - 3600_000 * 8,
      },
      {
        id: 'pc_2',
        memberId: m2.id,
        amount: 10000,
        currency: 'JPY',
        rateToBase: rates.JPY,
        date: today,
        note: '出發前公費',
        createdAt: Date.now() - 3600_000 * 8,
      },
      {
        id: 'pc_3',
        memberId: m3.id,
        amount: 10000,
        currency: 'JPY',
        rateToBase: rates.JPY,
        date: today,
        note: '出發前公費',
        createdAt: Date.now() - 3600_000 * 8,
      },
    ],
    expenses,
    settledTransferKeys: [],
    createdAt: Date.now() - 3600_000 * 10,
  };
}

export function migrateTrip(trip: Trip): Trip {
  // Always normalize settlement baseCurrency to TWD so every expense cleanly shows Local Currency + TWD
  if (trip.baseCurrency !== 'TWD') {
    const fixedRates = buildFallbackRates('TWD');
    const hadStaleTwdRates = trip.expenses.some((e) => e.currency === 'TWD' && e.rateToBase === 1);
    return {
      ...trip,
      localCurrency: trip.localCurrency ?? trip.baseCurrency,
      baseCurrency: 'TWD',
      exchangeRates: fixedRates,
      expenses: trip.expenses.map((e) => ({
        ...e,
        rateToBase:
          e.currency === 'TWD'
            ? 1
            : hadStaleTwdRates && e.rateToBase > 0
              ? e.rateToBase
              : (fixedRates[e.currency] ?? 1),
      })),
      poolContributions: trip.poolContributions.map((c) => ({
        ...c,
        rateToBase:
          c.currency === 'TWD'
            ? 1
            : hadStaleTwdRates && c.rateToBase > 0
              ? c.rateToBase
              : (fixedRates[c.currency] ?? 1),
      })),
    };
  }

  return {
    ...trip,
    localCurrency: trip.localCurrency ?? 'TWD',
  };
}

export function loadTrips(): Trip[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const sample = [createSampleTrip()];
      saveTrips(sample);
      return sample;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const migrated = (parsed as Trip[]).map(migrateTrip);
      saveTrips(migrated);
      return migrated;
    }
    return [createSampleTrip()];
  } catch {
    return [createSampleTrip()];
  }
}

export function saveTrips(trips: Trip[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadActiveTripId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_TRIP_KEY);
  } catch {
    return null;
  }
}

export function saveActiveTripId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_TRIP_KEY, id);
  } catch {
    // ignore
  }
}

export function loadThemePreference(): ThemePreference {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
    return 'system';
  } catch {
    return 'system';
  }
}

export function saveThemePreference(theme: ThemePreference): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
