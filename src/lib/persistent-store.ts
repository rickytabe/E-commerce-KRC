"use client";

import { useSyncExternalStore } from "react";

/**
 * A tiny localStorage-backed store usable with useSyncExternalStore.
 * The server (and the first client render) always see `initial`, so
 * hydration never mismatches; stored values apply right after.
 */
export function createPersistentStore<T>(key: string, initial: T) {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cachedValue: T = initial;

  const read = (): T => {
    const raw = window.localStorage.getItem(key);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      try {
        cachedValue = raw == null ? initial : (JSON.parse(raw) as T);
      } catch {
        cachedValue = initial;
      }
    }
    return cachedValue;
  };

  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) cb();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };

  const set = (next: T | ((prev: T) => T)) => {
    const value = typeof next === "function" ? (next as (p: T) => T)(read()) : next;
    window.localStorage.setItem(key, JSON.stringify(value));
    listeners.forEach((cb) => cb());
  };

  const useValue = () => useSyncExternalStore(subscribe, read, () => initial);

  return { useValue, set, read };
}
