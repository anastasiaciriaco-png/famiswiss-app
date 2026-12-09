import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

/** localStorage that never throws (private mode, blocked storage) and syncs across components. */
function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
const listeners = new Set<() => void>();
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: keep working in memory for this visit */
  }
  memory.set(key, value);
  listeners.forEach((l) => l());
}
const memory = new Map<string, unknown>();

export function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const subscribe = useCallback((cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }, []);
  const get = useCallback(() => (memory.has(key) ? memory.get(key) : (memory.set(key, read(key, fallback)), memory.get(key))) as T, [key, fallback]);
  const value = useSyncExternalStore(subscribe, get, get);
  return [value, (v: T) => write(key, v)];
}

const EMPTY: string[] = [];
export function useFavorites() {
  const [ids, setIds] = useStored<string[]>('fs.favorites', EMPTY);
  const has = (id: string) => ids.includes(id);
  const toggle = (id: string) => setIds(has(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return { ids, has, toggle };
}

export type Theme = 'system' | 'light' | 'dark';
export function useTheme() {
  const [theme, setTheme] = useStored<Theme>('fs.theme', 'system');
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  return { theme, setTheme };
}

/** Position from the browser, used only on this device and never sent anywhere. */
export type GeoState = { status: 'idle' | 'asking' | 'ok' | 'denied' | 'unavailable'; pos?: { lat: number; lon: number } };
export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: 'idle' });
  const ask = useCallback(() => {
    if (!('geolocation' in navigator)) return setState({ status: 'unavailable' });
    setState((s) => ({ ...s, status: 'asking' }));
    navigator.geolocation.getCurrentPosition(
      (p) => setState({ status: 'ok', pos: { lat: p.coords.latitude, lon: p.coords.longitude } }),
      (err) => setState({ status: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }, []);
  return { ...state, ask };
}
