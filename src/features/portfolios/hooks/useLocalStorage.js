// useLocalStorage.js: persistent React state backed by localStorage.
// SSR-safe (guards window), tolerant of corrupt JSON, and syncs across tabs.

import { useCallback, useEffect, useRef, useState } from "react";

export function useLocalStorage(key, initialValue) {
  const readValue = useCallback(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const raw = window.localStorage.getItem(key);
      return raw != null ? JSON.parse(raw) : initialValue;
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
          if (typeof window !== "undefined") {
            window.localStorage.setItem(key, JSON.stringify(next));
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
          setStoredState(e.newValue != null ? JSON.parse(e.newValue) : initialValue);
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
