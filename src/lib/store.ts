import { useEffect, useState } from 'react';

/** useState mirrored to localStorage. */
export function usePersistent<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initial;
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...(initial as object), ...JSON.parse(raw) } as T : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, setValue];
}

/** Most materials the compare view holds at once. */
export const MAX_COMPARE = 6;

/** Compare list, read from the URL (?c=asa,pc) or localStorage. useNav writes it back to the URL. */
export function useCompare(): [string[], (fn: (p: string[]) => string[]) => void] {
  const [ids, setIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const fromUrl = new URLSearchParams(location.search).get('c');
    if (fromUrl) return fromUrl.split(',').filter(Boolean).slice(0, MAX_COMPARE);
    try { return JSON.parse(localStorage.getItem('fx.compare') || '[]'); } catch { return []; }
  });
  useEffect(() => {
    localStorage.setItem('fx.compare', JSON.stringify(ids));
  }, [ids]);
  return [ids, (fn) => setIds((p) => fn(p).slice(0, MAX_COMPARE))];
}
