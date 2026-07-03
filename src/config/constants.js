// Deprecated global key - use getGeminiKey(username) instead
export const GEMINI_KEY = "hayat_gemini_api_key";

// Namespaced API Key for user isolation (BUG-STORE-11)
export const getGeminiKey = (username) => {
  return `hayat_${username?.toLowerCase() || 'default'}_gemini_key`;
};
