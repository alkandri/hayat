export function purgeLegacyGeminiKeys() {
  if (typeof window === 'undefined') return;
  Object.keys(localStorage)
    .filter(k => /_gemini_key$/.test(k) || k === 'hayat_gemini_api_key')
    .forEach(k => localStorage.removeItem(k));
}
