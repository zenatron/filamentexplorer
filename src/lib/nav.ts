import { useCallback, useEffect, useRef, useState } from 'react';
import { byId } from '../data/filaments';
import { DEFAULT_FILTERS, filtersFromParams, filtersToParams, type Filters } from './filters';
import { DEFAULT_SORT, isSortKey, type Sort } from './sort';

export type View = 'explorer' | 'ashby' | 'matcher' | 'compare';
const VIEWS: View[] = ['explorer', 'ashby', 'matcher', 'compare'];

export interface Nav { view: View; openId: string | null; filters: Filters; sort: Sort }
/** Kept in history.state. `sheet`: sheet entries stacked since the list. `linked`: that stack began on a shared sheet link, so there is no list entry behind it. `panel`: the phone filter panel. */
interface Entry { sheet?: number; panel?: boolean; linked?: boolean }
const entry = () => (history.state ?? {}) as Entry;

function read(): Nav {
  if (typeof window === 'undefined') return { view: 'explorer', openId: null, filters: DEFAULT_FILTERS, sort: DEFAULT_SORT };
  const q = new URLSearchParams(location.search);
  const m = q.get('m'), v = q.get('v') as View, [key, dir] = (q.get('s') ?? '').split('.');
  return {
    view: VIEWS.includes(v) ? v : 'explorer',
    openId: m && byId[m] ? m : null,
    filters: filtersFromParams(q),
    sort: isSortKey(key) ? { key, dir: dir === 'desc' ? -1 : 1 } : DEFAULT_SORT,
  };
}

function write(n: Nav, compare: string[]): string {
  const q = new URLSearchParams();
  if (n.view !== 'explorer') q.set('v', n.view);
  if (n.openId) q.set('m', n.openId);
  if (compare.length) q.set('c', compare.join(','));
  filtersToParams(n.filters, q);
  if (n.sort.key !== DEFAULT_SORT.key || n.sort.dir !== DEFAULT_SORT.dir) q.set('s', `${n.sort.key}.${n.sort.dir > 0 ? 'asc' : 'desc'}`);
  // Commas are safe in a query, and keep shared links readable.
  const s = q.toString().replace(/%2C/g, ',');
  return location.pathname + (s ? `?${s}` : '') + location.hash;
}

/**
 * View, open sheet, filters and sort, mirrored to the URL. Opening a view or sheet adds a history entry,
 * so Back undoes it; filters, sort and compare update the current entry.
 */
export function useNav(compare: string[]) {
  const [nav, setNav] = useState<Nav>(read);
  const [panel, setPanel] = useState(false);
  const [tick, setTick] = useState(0);
  const live = useRef({ nav, panel });
  live.current = { nav, panel };
  const pending = useRef<{ url: string; timer: number } | null>(null);
  const flush = () => {
    const p = pending.current;
    if (!p) return;
    clearTimeout(p.timer);
    pending.current = null;
    try { history.replaceState(history.state, '', p.url); } catch {}
  };

  // Safari rejects rapid replaceState calls, so typing in the search box is batched.
  useEffect(() => {
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = { url: write(nav, compare), timer: window.setTimeout(flush, 200) };
  }, [nav, compare, tick]);

  useEffect(() => {
    const pop = () => {
      if (pending.current) { clearTimeout(pending.current.timer); pending.current = null; }
      // Leaving the filter panel keeps the filters chosen in it.
      if (live.current.panel) setPanel(false);
      else setNav(read());
      setTick((t) => t + 1);
    };
    const hide = () => flush();
    addEventListener('popstate', pop);
    addEventListener('pagehide', hide);
    return () => { removeEventListener('popstate', pop); removeEventListener('pagehide', hide); };
  }, []);

  const go = useCallback((patch: Partial<Nav>) => {
    const cur = live.current.nav, next = { ...cur, ...patch };
    if (next.view !== cur.view || next.openId !== cur.openId) {
      flush();
      const e = entry();
      const state: Entry = next.openId ? { sheet: (e.sheet ?? 0) + 1, linked: e.linked || (!!cur.openId && !e.sheet) } : {};
      history.pushState(state, '', write(next, compare));
    }
    setNav(next);
  }, [compare]);

  /** Close the sheet by going back to the list, or in place when the page was opened on a sheet. */
  const closeSheet = useCallback(() => {
    flush();
    const { sheet = 0, linked } = entry();
    if (sheet > 0 && !linked) history.go(-sheet);
    else { history.replaceState({}, '', location.href); setNav((n) => ({ ...n, openId: null })); }
  }, []);

  const openPanel = useCallback(() => { flush(); history.pushState({ panel: true } satisfies Entry, '', location.href); setPanel(true); }, []);
  const closePanel = useCallback(() => { flush(); entry().panel ? history.back() : setPanel(false); }, []);

  return { ...nav, panel, go, closeSheet, openPanel, closePanel };
}
