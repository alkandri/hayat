// Lightweight client i18n (EN/AR) backed by locales/*.json.
// The Zustand store drives instant language + direction switching.
import en from '../locales/en.json';
import ar from '../locales/ar.json';

export type Lang = 'en' | 'ar';

type Dict = Record<string, string>;

const dictionaries: Record<Lang, Dict> = {
  en: en.stockValuation as Dict,
  ar: ar.stockValuation as Dict,
};

export function translate(lang: Lang, key: string): string {
  return dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
}
