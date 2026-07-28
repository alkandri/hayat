import { useState, useEffect, useCallback } from "react";
import CryptoJS from "crypto-js";

// Secret key for local encryption
const SECRET_KEY = "hayat_finance_local_secret_key";

export function useLocalStorage(key, initialValue, encrypt = true) {
  const shouldEncrypt = encrypt && key.startsWith('finance_app_data');

  // Get from local storage then parse stored json or return initialValue
  const readValue = useCallback(() => {
    if (typeof window === "undefined") {
      return initialValue;
    }

    try {
      const item = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {} }).getItem(key);
      if (item === null || item === undefined) return initialValue;
      
      // Handle bare strings gracefully
      if (item === 'en' || item === 'ar') return item;

      // Try decrypting if encryption is enabled
      if (shouldEncrypt) {
        try {
          const bytes = CryptoJS.AES.decrypt(item, SECRET_KEY);
          const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
          if (decryptedString) {
            return JSON.parse(decryptedString);
          }
        } catch {
          // Might not be encrypted yet (legacy data), fall through to normal parse
        }
      }
      
      return JSON.parse(item);
    } catch (error) {
      console.warn(`Error reading/parsing localStorage key "${key}":`, error);
      // Fallback: If it's a bare string that failed JSON.parse, return it directly
      const item = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {} }).getItem(key);
      if (item && !item.startsWith('{') && !item.startsWith('[')) {
        return item;
      }
      return initialValue;
    }
  }, [key, initialValue, shouldEncrypt]);

  const [prevKey, setPrevKey] = useState(key);
  const [storedValue, setStoredValue] = useState(readValue);

  if (key !== prevKey) {
    setPrevKey(key);
    setStoredValue(readValue());
  }

  // Return a wrapped version of useState's setter function that persists the new value to localStorage.
  const setValue = (value) => {
    try {
      setStoredValue((prevStoredValue) => {
        const valueToStore = value instanceof Function ? value(prevStoredValue) : value;
        if (typeof window !== "undefined") {
          const jsonString = JSON.stringify(valueToStore);
          const finalString = shouldEncrypt ? CryptoJS.AES.encrypt(jsonString, SECRET_KEY).toString() : jsonString;
          
          (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {} }).setItem(key, finalString);
          window.dispatchEvent(new CustomEvent("local-storage", { detail: { key } }));
        }
        return valueToStore;
      });
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error);
    }
  };

  // Optional: Listen to storage events from other tabs
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.type === 'storage' && e.key && e.key !== key) return;
      if (e.type === 'local-storage' && e.detail && e.detail.key !== key) return;
      setStoredValue(readValue());
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("local-storage", handleStorageChange);

    // Polling mechanism to catch same-tab manual devtools modifications
    let lastValue = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {} }).getItem(key);
    const interval = setInterval(() => {
      const current = (typeof window !== 'undefined' ? window.localStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {} }).getItem(key);
      if (current !== lastValue) {
        lastValue = current;
        setStoredValue(readValue());
      }
    }, 2000);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("local-storage", handleStorageChange);
      clearInterval(interval);
    };
  }, [key, readValue]);

  return [storedValue, setValue];
}
