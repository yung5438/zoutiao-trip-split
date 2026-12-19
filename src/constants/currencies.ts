import { ExpenseCategory } from '../types';

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  flag: string;
  decimals: number;
  /** Approximate fallback rate to TWD (1 unit = ? TWD) */
  fallbackToTwd: number;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'TWD', name: '新台幣', symbol: 'NT$', flag: '🇹🇼', decimals: 0, fallbackToTwd: 1 },
  { code: 'JPY', name: '日圓', symbol: '¥', flag: '🇯🇵', decimals: 0, fallbackToTwd: 0.215 },
  { code: 'KRW', name: '韓元', symbol: '₩', flag: '🇰🇷', decimals: 0, fallbackToTwd: 0.0235 },
  { code: 'USD', name: '美元', symbol: 'US$', flag: '🇺🇸', decimals: 2, fallbackToTwd: 32.2 },
  { code: 'EUR', name: '歐元', symbol: '€', flag: '🇪🇺', decimals: 2, fallbackToTwd: 34.8 },
  { code: 'THB', name: '泰銖', symbol: '฿', flag: '🇹🇭', decimals: 0, fallbackToTwd: 0.94 },
  { code: 'HKD', name: '港幣', symbol: 'HK$', flag: '🇭🇰', decimals: 2, fallbackToTwd: 4.13 },
  { code: 'SGD', name: '新加坡幣', symbol: 'S$', flag: '🇸🇬', decimals: 2, fallbackToTwd: 24.1 },
  { code: 'CNY', name: '人民幣', symbol: 'CN¥', flag: '🇨🇳', decimals: 2, fallbackToTwd: 4.45 },
  { code: 'GBP', name: '英鎊', symbol: '£', flag: '🇬🇧', decimals: 2, fallbackToTwd: 41.2 },
  { code: 'AUD', name: '澳幣', symbol: 'A$', flag: '🇦🇺', decimals: 2, fallbackToTwd: 21.0 },
  { code: 'VND', name: '越南盾', symbol: '₫', flag: '🇻🇳', decimals: 0, fallbackToTwd: 0.00127 },
];

export const CURRENCY_MAP: Record<string, CurrencyInfo> = Object.fromEntries(
  CURRENCIES.map((c) => [c.code, c])
);

export function getCurrencyInfo(code: string): CurrencyInfo {
  return (
    CURRENCY_MAP[code] ?? {
      code,
      name: code,
      symbol: `${code} `,
      flag: '🌍',
      decimals: 2,
      fallbackToTwd: 1,
    }
  );
}

/** Build fallback rates expressed as: 1 unit of each currency -> baseCurrency */
export function buildFallbackRates(baseCurrency: string): Record<string, number> {
  const baseInfo = getCurrencyInfo(baseCurrency);
  const baseToTwd = baseInfo.fallbackToTwd || 1;
  const rates: Record<string, number> = {};
  for (const c of CURRENCIES) {
    if (c.code === baseCurrency) {
      rates[c.code] = 1;
    } else {
      const raw = c.fallbackToTwd / baseToTwd;
      rates[c.code] = Number(raw.toPrecision(5));
    }
  }
  return rates;
}

export function formatMoney(amount: number, currencyCode: string, showSign = false): string {
  const info = getCurrencyInfo(currencyCode);
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('zh-TW', {
    minimumFractionDigits: info.decimals,
    maximumFractionDigits: info.decimals,
  });
  const sign = amount < -0.0001 ? '-' : showSign && amount > 0.0001 ? '+' : '';
  return `${sign}${info.symbol}${formatted}`;
}

export const MEMBER_COLORS = [
  '#0d9488', // teal
  '#2563eb', // blue
  '#ea580c', // orange
  '#9333ea', // purple
  '#e11d48', // rose
  '#16a34a', // green
  '#d97706', // amber
  '#0284c7', // sky
  '#db2777', // pink
  '#4f46e5', // indigo
];

export interface CategoryMeta {
  id: ExpenseCategory;
  label: string;
  color: string;
  bgClass: string;
  textClass: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'food',
    label: '餐飲美食',
    color: '#f97316',
    bgClass: 'bg-orange-100 dark:bg-orange-950/60',
    textClass: 'text-orange-600 dark:text-orange-400',
  },
  {
    id: 'transport',
    label: '交通移動',
    color: '#3b82f6',
    bgClass: 'bg-blue-100 dark:bg-blue-950/60',
    textClass: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'lodging',
    label: '住宿飯店',
    color: '#8b5cf6',
    bgClass: 'bg-violet-100 dark:bg-violet-950/60',
    textClass: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'ticket',
    label: '門票體驗',
    color: '#10b981',
    bgClass: 'bg-emerald-100 dark:bg-emerald-950/60',
    textClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'shopping',
    label: '購物伴手',
    color: '#ec4899',
    bgClass: 'bg-pink-100 dark:bg-pink-950/60',
    textClass: 'text-pink-600 dark:text-pink-400',
  },
  {
    id: 'other',
    label: '其他雜支',
    color: '#64748b',
    bgClass: 'bg-slate-100 dark:bg-slate-800',
    textClass: 'text-slate-600 dark:text-slate-300',
  },
];

export const CATEGORY_MAP: Record<ExpenseCategory, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<ExpenseCategory, CategoryMeta>;
