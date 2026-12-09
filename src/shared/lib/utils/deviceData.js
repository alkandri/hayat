/**
 * "Forget my data on this device" (PRIV-01).
 *
 * Logging out deliberately keeps a user's encrypted finance store: deleting it would destroy
 * their history whenever the server sync is incomplete. That leaves a gap on a shared or public
 * device, so this is offered as an explicit, clearly-labelled action instead of a logout side effect.
 *
 * It removes only the given identity's own keys plus the local account list entry, and it never
 * touches another account's data or anything the server holds.
 */

const USER_SCOPED_PREFIXES = [
  'finance_app_data',
  'finance_app_navMode',
  'hayat_finance_store',
  'hayat-app-storage',
  'hayatech_stockval_session',
  'hayat_slides_completed',
  'hayat_settings',
  'hayat_simulated',
  'myportfolios.portfolios.v1',
  'myportfolios.transactions.v1',
];

const norm = (v) => String(v || '').trim().normalize('NFC').toLowerCase();

/**
 * @param {{ id?: string|null, name?: string|null, email?: string|null }} identity
 * @param {Storage} [storage]
 * @returns {number} how many keys were removed (handy for tests and for the confirmation toast)
 */
export function forgetDeviceData(identity, storage) {
  const store = storage || (typeof window !== 'undefined' ? window.localStorage : null);
  if (!store || !identity) return 0;

  const ids = new Set(
    [identity.id, identity.name].filter(Boolean).map((v) => String(v).trim())
  );
  const lowerIds = new Set([...ids].map(norm));
  let removed = 0;

  const keys = [];
  for (let i = 0; i < store.length; i += 1) {
    const key = store.key(i);
    if (key) keys.push(key);
  }

  for (const key of keys) {
    let owned = false;

    for (const prefix of USER_SCOPED_PREFIXES) {
      if (!key.startsWith(`${prefix}_`)) continue;
      const suffix = key.slice(prefix.length + 1);
      if (ids.has(suffix) || lowerIds.has(norm(suffix))) owned = true;
      // `${id}_hayatech_stockval_session` (legacy inverted form)
      break;
    }

    if (!owned) {
      const inverted = key.match(/^(.+)_hayatech_stockval_session$/);
      if (inverted && (ids.has(inverted[1]) || lowerIds.has(norm(inverted[1])))) owned = true;
    }

    if (owned) {
      store.removeItem(key);
      removed += 1;
    }
  }

  // The device's own account list: drop only this person's entry, keep anyone else's.
  try {
    const raw = store.getItem('finance_app_users_list');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const kept = parsed.filter((u) => {
          if (!u) return false;
          const matches =
            (u.id && lowerIds.has(norm(u.id))) ||
            (u.name && lowerIds.has(norm(u.name))) ||
            (u.email && identity.email && norm(u.email) === norm(identity.email));
          return !matches;
        });
        store.setItem('finance_app_users_list', JSON.stringify(kept));
        removed += 1;
      }
    }
  } catch (e) {}

  // Lock-screen preference belongs to this device/account pair too.
  try {
    const email = norm(identity.email);
    if (email) store.removeItem(`hayat_lock_prefs:${email}`);
  } catch (e) {}

  return removed;
}
