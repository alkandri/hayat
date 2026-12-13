// One weak-PIN rule for every place a PIN is chosen: the registration and PIN forms (client) and every
// set-PIN path of /api/auth (server). The format rule (4 to 6 digits) is checked separately.
//
// Intentional exemption: the public "Try Demo" PIN (DEMO_ACCOUNT_PIN in src/shared/lib/demoAccount.js,
// DEMO_PIN in backend/db.js) is '1234', which pinWeakness() calls a 'sequence'. It is published and
// documented, and this rule is applied only where a PIN is chosen (register, PIN change, recovery,
// legacy migration), never on sign-in, so the demo keeps working. Do not "fix" the demo PIN here:
// changing it breaks the shipped demo. b03_demo_pin_exemption.test.jsx asserts both facts.

// Frequently chosen PINs that the repeat/sequence rules below do not already catch.
export const COMMON_PINS = new Set([
  '1212', '1004', '2000', '2001', '6969', '1122', '1313', '1010', '2580', '0852',
  '123123', '121212', '112233', '159753', '147258', '789456', '696969', '102030',
]);

/**
 * Why a PIN is too easy to guess, or null when it is acceptable.
 * 'repeated' = one digit repeated (1111, 000000); 'sequence' = 4 or more digits in a row, up or down
 * (1234, 4321, 123456, 905678); 'common' = on the short common-PIN list.
 */
export function pinWeakness(pin) {
  const p = String(pin ?? '');
  if (!/^[0-9]{4,6}$/.test(p)) return null;
  if (/^(\d)\1+$/.test(p)) return 'repeated';
  let up = 1;
  let down = 1;
  for (let i = 1; i < p.length; i++) {
    const step = p.charCodeAt(i) - p.charCodeAt(i - 1);
    up = step === 1 ? up + 1 : 1;
    down = step === -1 ? down + 1 : 1;
    if (up >= 4 || down >= 4) return 'sequence';
  }
  if (COMMON_PINS.has(p)) return 'common';
  return null;
}

export const PIN_WEAKNESS_MESSAGES = {
  repeated: {
    en: 'Choose a PIN that is not one digit repeated (like 1111).',
    ar: 'اختر رمزاً سرياً لا يتكوّن من رقم واحد مكرر (مثل 1111).',
  },
  sequence: {
    en: 'Choose a PIN without 4 digits in a row (like 1234 or 4321).',
    ar: 'اختر رمزاً سرياً لا يحتوي على 4 أرقام متتالية (مثل 1234 أو 4321).',
  },
  common: {
    en: 'This PIN is one of the most commonly used. Choose one that is harder to guess.',
    ar: 'هذا الرمز من أكثر الرموز شيوعاً. اختر رمزاً يصعب تخمينه.',
  },
};

export function pinWeaknessMessage(reason, lang) {
  const entry = PIN_WEAKNESS_MESSAGES[reason];
  return entry ? entry[lang === 'en' ? 'en' : 'ar'] : null;
}
