import { useState, useEffect } from "react";

export function useLocalStorage(key, initialValue) {
  const sanitizeNumbers = (obj) => {
    if (obj === null || typeof obj !== 'object') {
      return (typeof obj === 'number' && obj < 0) ? Math.abs(obj) : obj;
    }
    if (Array.isArray(obj)) {
      return obj.map(sanitizeNumbers);
    }
    const sanitized = {};
    for (const [k, v] of Object.entries(obj)) {
      sanitized[k] = sanitizeNumbers(v);
    }
    return sanitized;
  };

  // Get from local storage then parse stored json or return initialValue
  const readValue = () => {
    if (typeof window === "undefined") {
      return initialValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      if (!item) return initialValue;
      
      // Handle bare strings gracefully (migration for finance_app_lang)
      if (item === 'en' || item === 'ar') return item;
      
      const parsed = JSON.parse(item);
      
      // Sanitize negative numbers recursively to prevent corrupted state
      if (key.startsWith('finance_app_data')) {
        return sanitizeNumbers(parsed);
      }
      return parsed;
    } catch (error) {
      console.warn(`Error reading/parsing localStorage key "${key}":`, error);
      // Fallback: If it's a bare string that failed JSON.parse, return it directly
      const item = window.localStorage.getItem(key);
      if (item && !item.startsWith('{') && !item.startsWith('[')) {
        return item;
      }
      return initialValue;
    }
  };

  const [storedValue, setStoredValue] = useState(readValue);

  useEffect(() => {
    setStoredValue(readValue());
  }, [key]);

  // Return a wrapped version of useState's setter function that persists the new value to localStorage.
  const setValue = (value) => {
    try {
      setStoredValue((prevStoredValue) => {
        const valueToStore = value instanceof Function ? value(prevStoredValue) : value;
        if (typeof window !== "undefined") {
          window.localStorage.setItem(key, JSON.stringify(valueToStore));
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

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("local-storage", handleStorageChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [storedValue, setValue];
}
