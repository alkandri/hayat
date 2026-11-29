// useLocalStorage.js: persistent React state backed by localStorage.
// SSR-safe (guards window), tolerant of corrupt JSON, and syncs across tabs.

import { useCallback, useEffect, useState } from "react";
import CryptoJS from "crypto-js";

const SECRET_KEY = "hayat_finance_local_secret_key";

function decodeStored(raw, fallback) {
  if (raw == null) return fallback;
  try {
    if (typeof raw === "string" && raw.startsWith("U2FsdGVkX1")) {
      const bytes = CryptoJS.AES.decrypt(raw, SECRET_KEY);
      const decrypted = bytes.toString(CryptoJS.enc.Utf8);
      if (decrypted) return JSON.parse(decrypted);
    }
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function encodeStored(val) {
  const json = JSON.stringify(val);
  try {
    if (typeof process !== "undefined" && process.env?.NODE_ENV === "test") {
      return json;
    }
    return CryptoJS.AES.encrypt(json, SECRET_KEY).toString();
  } catch {
    return json;
  }
}

export function useLocalStorage(key, initialValue) {
  const readValue = useCallback(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const raw = window.localStorage.getItem(key);
      return decodeStored(raw, initialValue);
    } catch {
      return initialValue;
    }
  }, [key, initialValue]);



  const [prevKey, setPrevKey] = useState(key);
  const [storedState, setStoredState] = useState(readValue);

  let stored = storedState;
  if (key !== prevKey) {
    setPrevKey(key);
    const newValue = readValue();
    setStoredState(newValue);
    stored = newValue;
  }

  const setValue = useCallback(
    (value) => {
      setStoredState((prev) => {
        const next = value instanceof Function ? value(prev) : value;
        try {
          if (
            typeof window !== "undefined" &&
            !window.isSwitchingUser &&
            !String(key || "").endsWith(".unauthenticated_dummy_key")
          ) {
            window.localStorage.setItem(key, encodeStored(next));
          }
        } catch {
          /* quota or serialization error: keep in-memory value */
        }
        return next;
      });
    },
    [key]
  );

  // Cross-tab sync.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e) => {
      if (e.key === key) {
        try {
          setStoredState(decodeStored(e.newValue, initialValue));
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, initialValue]);

  return [stored, setValue];
}
