import { KW_BASE_SET, DEAD_KW_SYMBOLS, resolveKuwaitiQuery } from './kuwaitTickers.js';

export const KW_INDEX_ALIASES = new Set(['^KWSE', 'KWSE', 'BKA', '^BKA']);

export const KW_INDEX_BASKET = ['KFH.KW', 'NBK.KW', 'ZAIN.KW', 'BOUBYAN.KW', 'GBK.KW'];

export function normalizeTicker(raw) {
  let s = raw.trim().toUpperCase();
  if (!s) return s;
  if (KW_BASE_SET.has(s)) return `${s}.KW`;          // KFH → KFH.KW
  if (s.endsWith('.KW')) return s;                    // already suffixed
  const resolved = resolveKuwaitiQuery(raw);          // "بيتك" → KFH.KW
  if (resolved) return resolved;
  return s;                                           // global tickers / FX pass through
}

export function parseSymbolsParam(param) {
  const joined = Array.isArray(param) ? param.join(',') : (param ?? '');
  const parts = joined.split(',').map(p => p.trim()).filter(Boolean);
  const expandIndex = parts.some(p => KW_INDEX_ALIASES.has(p.toUpperCase()));
  const maxUserSymbols = expandIndex ? Math.max(0, 30 - KW_INDEX_BASKET.length) : 30;
  const symbols = [...new Set(
    parts.map(normalizeTicker)
      .filter(s => s && !KW_INDEX_ALIASES.has(s) && !DEAD_KW_SYMBOLS.has(s))
  )].slice(0, maxUserSymbols);
  if (expandIndex) {
    for (const b of KW_INDEX_BASKET) {
      if (!symbols.includes(b)) symbols.push(b);
    }
  }
  return { symbols: symbols.slice(0, 30), expandIndex };
}
