const CryptoJS = require('crypto-js');

console.log('String 1234:', CryptoJS.SHA256("1234").toString());
console.log('Number 1234:', CryptoJS.SHA256(1234).toString());
