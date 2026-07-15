const CryptoJS = require('crypto-js');
console.log('Str:', CryptoJS.SHA256('1234').toString());
console.log('Num:', CryptoJS.SHA256(1234).toString());
