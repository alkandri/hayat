const KW_KNOWN = new Set([
  'KFH', 'NBK', 'AUB', 'ZAIN', 'AGLTY', 'BOUBYAN', 'GBK', 'BURG', 'ALIMTIAZ', 'MABANEE',
]);

/** Normalize user/UI symbols to Yahoo Finance symbols. */
export function normalizeTicker(raw) {
  let s = raw.trim().toUpperCase();
  if (!s) return s;
  // Kuwaiti stocks: ensure .KW suffix
  if (KW_KNOWN.has(s)) return `${s}.KW`;
  if (s.endsWith('.KW') || s.endsWith('.KW')) return s;
  // Boursa Kuwait index
  if (s === 'KWSE' || s === '^KWSE') return '^KWSE';
  // FX pairs like USDKWD=X pass through
  return s;
}

export function parseSymbolsParam(param) {
  const joined = Array.isArray(param) ? param.join(',') : (param ?? '');
  return [...new Set(joined.split(',').map(normalizeTicker).filter(Boolean))].slice(0, 25);
}
