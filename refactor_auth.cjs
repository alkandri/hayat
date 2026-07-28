const fs = require('fs');

// 1. Refactor src/services/api.js
let apiCode = fs.readFileSync('src/services/api.js', 'utf8');

// Replace hashPin
apiCode = apiCode.replace(
  /export const hashPin = \(pin, providedSalt = null\) => \{[\s\S]*?return `pbkdf2:\$\{salt\}:\$\{hash\}`;[\s\S]*?\};/,
  `export const hashPin = async (pin, providedSalt = null) => {
  if (!pin) return '';
  const encoder = new TextEncoder();
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  let saltArray;
  if (providedSalt) {
    saltArray = new Uint8Array(providedSalt.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
  } else {
    saltArray = crypto.getRandomValues(new Uint8Array(16));
  }

  const hashBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltArray,
      iterations: 100000,
      hash: 'SHA-256'
    },
    passwordKey,
    256
  );

  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  const saltHex = Array.from(saltArray).map(b => b.toString(16).padStart(2, '0')).join('');
  
  return \`pbkdf2:\${saltHex}:\${hashHex}\`;
};`
);

// Replace verifyPin
apiCode = apiCode.replace(
  /export const verifyPin = \(rawPin, storedHash\) => \{[\s\S]*?return \{ matches, needsUpgrade: matches \};[\s\S]*?\};/,
  `export const verifyPin = async (rawPin, storedHash) => {
  if (!storedHash) return { matches: false, needsUpgrade: false };
  
  if (storedHash.startsWith('pbkdf2:')) {
    const [, salt, hash] = storedHash.split(':');
    const computedHashString = await hashPin(rawPin, salt);
    const [, , computedHashHex] = computedHashString.split(':');
    return { matches: computedHashHex === hash, needsUpgrade: false };
  } else if (storedHash.includes(':')) {
    const [salt, hash] = storedHash.split(':');
    const computedHash = CryptoJS.HmacSHA256(rawPin, salt).toString(CryptoJS.enc.Hex);
    const matches = computedHash === hash;
    return { matches, needsUpgrade: matches };
  } else {
    const legacyHash = CryptoJS.SHA256(rawPin).toString(CryptoJS.enc.Hex);
    const matches = legacyHash === storedHash;
    return { matches, needsUpgrade: matches };
  }
};`
);

// Update api.js references to hashPin
apiCode = apiCode.replace(
  /const pinHash = hashPin\(normalizedPin\);/g,
  `const pinHash = await hashPin(normalizedPin);`
);
apiCode = apiCode.replace(
  /const pinHash = hashPin\(newPin\);/g,
  `const pinHash = await hashPin(newPin);`
);
apiCode = apiCode.replace(
  /pin: hashPin\(pin \|\| '1234'\)/g,
  `pin: await hashPin(pin || '1234')`
);

// Fix storing credentials separately during registration
apiCode = apiCode.replace(
  /const newUser = \{[\s\S]*?created_at: new Date\(\)\.toISOString\(\)[\s\S]*?\};/,
  `const newUser = {
      name,
      email,
      role,
      status: 'active',
      disabledModules: {},
      last_active: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    
    // Store credentials separately
    const credsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null }).getItem('finance_app_credentials');
    const creds = credsStr ? JSON.parse(credsStr) : {};
    creds[name] = pinHash;
    (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem('finance_app_credentials', JSON.stringify(creds));
`
);

// Fix updateUserPin to store in credentials separately
apiCode = apiCode.replace(
  /updatedUser\.pin = pinHash;/g,
  `const credsStr = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null }).getItem('finance_app_credentials');
        const creds = credsStr ? JSON.parse(credsStr) : {};
        creds[updatedUser.name] = pinHash;
        (typeof window !== 'undefined' ? window.localStorage : { setItem: () => {} }).setItem('finance_app_credentials', JSON.stringify(creds));
        delete updatedUser.pin;`
);

// Write back api.js
fs.writeFileSync('src/services/api.js', apiCode);


// 2. Refactor AuthContext.jsx
let authCode = fs.readFileSync('src/context/AuthContext.jsx', 'utf8');

if (!authCode.includes('const initializeAuth = async () => {')) {
  authCode = authCode.replace(
    /useEffect\(\(\) => \{[\s\S]*?let isMounted = true;/,
    `useEffect(() => {
    let isMounted = true;
    const initializeAuth = async () => {`
  );

  authCode = authCode.replace(
    /return \(\) => \{[\s\S]*?isMounted = false;[\s\S]*?\};[\s\S]*?\}, \[\]\);/,
    `};
    initializeAuth();
    return () => {
      isMounted = false;
    };
  }, []);`
  );

  authCode = authCode.replace(/pin: hashPin\('1234'\)/g, `pin: await hashPin('1234')`);
  
  // Make sure to remove pins before storing
  authCode = authCode.replace(
    /allUsers\.push\(admin\);/g,
    `const credsStr = window.localStorage.getItem('finance_app_credentials');
            const creds = credsStr ? JSON.parse(credsStr) : {};
            creds[admin.name] = admin.pin;
            window.localStorage.setItem('finance_app_credentials', JSON.stringify(creds));
            const safeAdmin = { ...admin };
            delete safeAdmin.pin;
            allUsers.push(safeAdmin);`
  );

  fs.writeFileSync('src/context/AuthContext.jsx', authCode);
}

// 3. Refactor PinScreen.jsx
let pinScreenCode = fs.readFileSync('src/components/ui/PinScreen.jsx', 'utf8');
pinScreenCode = pinScreenCode.replace(/hashed = hashPin\(normalizedPin\);/g, 'hashed = await hashPin(normalizedPin);');
pinScreenCode = pinScreenCode.replace(/const result = verifyPin/g, 'const result = await verifyPin');
fs.writeFileSync('src/components/ui/PinScreen.jsx', pinScreenCode);

console.log('Auth refactoring completed');
