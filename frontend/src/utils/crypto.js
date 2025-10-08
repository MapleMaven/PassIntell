import CryptoJS from 'crypto-js';

// The salt should be a random string and stored securely
// For this example, we'll use a hardcoded salt
const salt = 'somesalt';

export const encrypt = (data, masterPassword) => {
  const key = CryptoJS.PBKDF2(masterPassword, salt, {
    keySize: 256 / 32,
    iterations: 1000,
  });
  const iv = CryptoJS.lib.WordArray.random(128 / 8);
  const encrypted = CryptoJS.AES.encrypt(data, key, {
    iv: iv,
    padding: CryptoJS.pad.Pkcs7,
    mode: CryptoJS.mode.CBC,
  });
  return iv.toString() + encrypted.toString();
};

export const decrypt = (encryptedData, masterPassword) => {
  const iv = CryptoJS.enc.Hex.parse(encryptedData.substr(0, 32));
  const encrypted = encryptedData.substr(32);
  const key = CryptoJS.PBKDF2(masterPassword, salt, {
    keySize: 256 / 32,
    iterations: 1000,
  });
  const decrypted = CryptoJS.AES.decrypt(encrypted, key, {
    iv: iv,
    padding: CryptoJS.pad.Pkcs7,
    mode: CryptoJS.mode.CBC,
  });
  return decrypted.toString(CryptoJS.enc.Utf8);
};

// Generate a deterministic vault ID from a master password
// This ensures the same password always opens the same vault
export const createVaultIdentifier = (googleId, masterPassword) => {
  const vaultIdKey = CryptoJS.PBKDF2(masterPassword, googleId + salt + '_vault', {
    keySize: 256 / 32,
    iterations: 10000, // Higher iterations for vault ID generation
  });
  return vaultIdKey.toString(CryptoJS.enc.Hex);
};