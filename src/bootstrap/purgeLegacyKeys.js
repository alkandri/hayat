export function purgeLegacyStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return;

  // 1. Purge legacy API keys
  try {
    Object.keys(localStorage)
      .filter(k => /_gemini_key$/.test(k) || k === 'hayat_gemini_api_key')
      .forEach(k => localStorage.removeItem(k));
  } catch (e) {}

  // 2. Defect #6 & O2 Security/Isolation fix: Proactively purge client-side credential tables, unscoped legacy stores, and seeded privileged accounts
  try {
    localStorage.removeItem('finance_app_credentials');
    localStorage.removeItem('finance_app_admin_key');
    localStorage.removeItem('finance_app_data_guest');
    localStorage.removeItem('hayat_finance_store_guest');
    localStorage.removeItem('hayat_finance_store');
    localStorage.removeItem('hayat_debt_store');
    ['', '.default', '.guest', '.unauthenticated_dummy_key'].forEach(sfx => {
      localStorage.removeItem(`myportfolios.portfolios.v1${sfx}`);
      localStorage.removeItem(`myportfolios.transactions.v1${sfx}`);
      localStorage.removeItem(`myportfolios.costOverrides.v1${sfx}`);
    });

    const privilegedNames = ['s1234', 'm1234', 'e1234'];
    privilegedNames.forEach(name => {
      localStorage.removeItem(`finance_app_data_${name}`);
      localStorage.removeItem(`hayat_finance_store_${name}`);
      localStorage.removeItem(`finance_app_navMode_${name}`);
    });

    // Remove seeded privileged accounts from users_list
    const usersStr = localStorage.getItem('finance_app_users_list');
    if (usersStr) {
      const parsed = JSON.parse(usersStr);
      if (Array.isArray(parsed)) {
        let strippedLegacyPin = false;
        const cleaned = parsed
          .filter(u => {
            if (!u) return false;
            const n = (u.name || '').trim().toLowerCase();
            const em = (u.email || '').trim().toLowerCase();
            if (privilegedNames.includes(n)) return false;
            if (em.endsWith('@financeos.com') || em.includes('@financeos.com')) return false;
            return true;
          })
          .map(u => {
            // Strip legacy unsalted SHA-256 or plaintext PINs from localStorage
            if (u.pin && !String(u.pin).startsWith('pbkdf2:')) {
              strippedLegacyPin = true;
              const { pin: _legacyPin, ...rest } = u;
              return rest;
            }
            return u;
          });
        if (cleaned.length !== parsed.length || strippedLegacyPin) {
          localStorage.setItem('finance_app_users_list', JSON.stringify(cleaned));
        }
      }
    }

    // Ensure current_user is not a seeded privileged account and never stores PIN hashes
    const currStr = localStorage.getItem('finance_app_current_user');
    if (currStr) {
      const curr = JSON.parse(currStr);
      if (curr) {
        const cn = (curr.name || '').trim().toLowerCase();
        const cem = (curr.email || '').trim().toLowerCase();
        if (privilegedNames.includes(cn) || cem.includes('@financeos.com')) {
          localStorage.removeItem('finance_app_current_user');
        } else if (curr.pin !== undefined) {
          const { pin: _currPin, ...safeCurr } = curr;
          localStorage.setItem('finance_app_current_user', JSON.stringify(safeCurr));
        }
      }
    }
  } catch (e) {}
}

export const purgeLegacyGeminiKeys = purgeLegacyStorage;

