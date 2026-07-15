const crypto = require('crypto');

console.log('Node crypto 1234:', crypto.createHash('sha256').update('1234').digest('hex'));
