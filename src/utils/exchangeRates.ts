import { CURRENCIES, buildFallbackRates } from '../constants/currencies';

/**
 * Fetches live exchange rates from open.er-api.com (no API key required, CORS-friendly).
 * Returns rates normalized as: 1 unit of [currency] = X units of [baseCurrency].
 * Falls back gracefully when offline.
 */
export async function fetchLiveExchangeRates(
  baseCurrency: string
): Promise<{ rates: Record<string, number>; isLive: boolean; updatedAt: number }> {
  const fallback = buildFallbackRates(baseCurrency);
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(baseCurrency)}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (!res.ok) {
      return { rates: fallback, isLive: false, updatedAt: Date.now() };
    }
    const data = (await res.json()) as { result?: string; rates?: Record<string, number> };
    if (data.result !== 'success' || !data.rates) {
      return { rates: fallback, isLive: false, updatedAt: Date.now() };
    }

    // API returns: 1 baseCurrency = data.rates[code] of `code`
    // We store:    1 `code` = (1 / data.rates[code]) of baseCurrency
    const converted: Record<string, number> = { ...fallback };
    for (const c of CURRENCIES) {
      if (c.code === baseCurrency) {
        converted[c.code] = 1;
      } else {
        const apiRate = data.rates[c.code];
        if (apiRate && apiRate > 0) {
          converted[c.code] = Number((1 / apiRate).toPrecision(5));
        }
      }
    }
    return { rates: converted, isLive: true, updatedAt: Date.now() };
  } catch {
    return { rates: fallback, isLive: false, updatedAt: Date.now() };
  }
}
