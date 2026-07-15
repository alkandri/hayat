const crypto = require('crypto');

async function testSubtle() {
  const encoder = new TextEncoder();
  const data = encoder.encode("1234");
  
  // Use crypto.subtle in Node (available in modern Node crypto.webcrypto)
  const subtle = crypto.webcrypto.subtle;
  const hash = await subtle.digest("SHA-256", data);
  const hashHex = Array.from(new Uint8Array(hash))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
            
  console.log("Subtle:", hashHex);
}

testSubtle();
