export interface KuwaitiStock {
  symbol: string; base: string; nameEn: string; nameAr: string; aliases: string[];
}

export const KUWAIT_STOCKS: KuwaitiStock[] = [
  { symbol: 'KFH.KW',       base: 'KFH',       nameEn: 'Kuwait Finance House',      nameAr: 'بيت التمويل الكويتي',   aliases: ['بيتك', 'beitak', 'kfh'] },
  { symbol: 'NBK.KW',       base: 'NBK',       nameEn: 'National Bank of Kuwait',   nameAr: 'بنك الكويت الوطني',     aliases: ['الوطني', 'وطني', 'nbk'] },
  { symbol: 'ZAIN.KW',      base: 'ZAIN',      nameEn: 'Zain Group',                nameAr: 'زين',                    aliases: ['زين', 'zain', 'mtc'] },
  { symbol: 'BOUBYAN.KW',   base: 'BOUBYAN',   nameEn: 'Boubyan Bank',              nameAr: 'بنك بوبيان',             aliases: ['بوبيان', 'boubyan'] },
  { symbol: 'GBK.KW',       base: 'GBK',       nameEn: 'Gulf Bank',                 nameAr: 'بنك الخليج',             aliases: ['الخليج', 'gulf bank', 'gbk'] },
  { symbol: 'BURG.KW',      base: 'BURG',      nameEn: 'Burgan Bank',               nameAr: 'بنك برقان',              aliases: ['برقان', 'burgan'] },
  { symbol: 'MABANEE.KW',   base: 'MABANEE',   nameEn: 'Mabanee Company',           nameAr: 'المباني',                aliases: ['المباني', 'مباني', 'mabanee', 'الأفنيوز'] },
  { symbol: 'KIB.KW',       base: 'KIB',       nameEn: 'Kuwait International Bank', nameAr: 'بنك الكويت الدولي',      aliases: ['الدولي', 'kib'] },
  { symbol: 'ABK.KW',       base: 'ABK',       nameEn: 'Al Ahli Bank of Kuwait',    nameAr: 'البنك الأهلي الكويتي',   aliases: ['الأهلي', 'ahli', 'abk'] },
  { symbol: 'CBK.KW',       base: 'CBK',       nameEn: 'Commercial Bank of Kuwait', nameAr: 'البنك التجاري الكويتي',  aliases: ['التجاري', 'tijari', 'cbk'] },
  { symbol: 'STC.KW',       base: 'STC',       nameEn: 'Kuwait Telecom (stc)',      nameAr: 'الاتصالات الكويتية stc', aliases: ['اس تي سي', 'stc', 'viva'] },
  { symbol: 'OOREDOO.KW',   base: 'OOREDOO',   nameEn: 'Ooredoo Kuwait',            nameAr: 'أوريدو',                 aliases: ['أوريدو', 'ooredoo', 'الوطنية'] },
  { symbol: 'JAZEERA.KW',   base: 'JAZEERA',   nameEn: 'Jazeera Airways',           nameAr: 'طيران الجزيرة',          aliases: ['الجزيرة', 'jazeera'] },
  { symbol: 'MEZZAN.KW',    base: 'MEZZAN',    nameEn: 'Mezzan Holding',            nameAr: 'ميزان القابضة',          aliases: ['ميزان', 'mezzan'] },
  { symbol: 'ALIMTIAZ.KW',  base: 'ALIMTIAZ',  nameEn: 'Al Imtiaz Investment',      nameAr: 'الامتياز للاستثمار',     aliases: ['الامتياز', 'imtiaz'] },
  { symbol: 'HUMANSOFT.KW', base: 'HUMANSOFT', nameEn: 'Humansoft Holding',         nameAr: 'هيومن سوفت',             aliases: ['هيومن', 'humansoft'] },
  { symbol: 'NIND.KW',      base: 'NIND',      nameEn: 'National Industries Group', nameAr: 'الصناعات الوطنية',       aliases: ['الصناعات', 'nind'] },
  { symbol: 'KPROJ.KW',     base: 'KPROJ',     nameEn: 'KIPCO',                     nameAr: 'مشاريع الكويت القابضة',  aliases: ['كيبكو', 'المشاريع', 'kipco'] },
];

export const DEAD_KW_SYMBOLS = new Set(['AGLTY.KW', 'WARBA.KW', 'KWSE.KW', 'BKP.KW']);

export const KW_BASE_SET = new Set(KUWAIT_STOCKS.map(s => s.base));
export const KW_SYMBOL_SET = new Set(KUWAIT_STOCKS.map(s => s.symbol));

const norm = (s: string) => s.trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');

const SEARCH_INDEX: Array<{ key: string; symbol: string }> = KUWAIT_STOCKS.flatMap(s => [
  { key: norm(s.base), symbol: s.symbol },
  { key: norm(s.symbol), symbol: s.symbol },
  { key: norm(s.nameEn), symbol: s.symbol },
  { key: norm(s.nameAr), symbol: s.symbol },
  ...s.aliases.map(a => ({ key: norm(a), symbol: s.symbol })),
]);

export function resolveKuwaitiQuery(query: string): string | null {
  const q = norm(query);
  if (!q) return null;
  const exact = SEARCH_INDEX.find(e => e.key === q);
  if (exact) return exact.symbol;
  const partial = SEARCH_INDEX.find(e => e.key.includes(q) || q.includes(e.key));
  return partial?.symbol ?? null;
}

export function suggestKuwaitiStocks(query: string, limit = 6): KuwaitiStock[] {
  const q = norm(query);
  if (!q) return [];
  return KUWAIT_STOCKS
    .filter(s => [s.base, s.symbol, s.nameEn, s.nameAr, ...s.aliases].some(k => norm(k).includes(q)))
    .slice(0, limit);
}
