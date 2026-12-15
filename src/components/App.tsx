import { useEffect, useMemo, useRef, useState } from 'react';
import { Sun, Moon, Monitor, Rows3, LayoutGrid, X } from 'lucide-react';
import { SearchBox } from './SearchBox';
import { filaments, byId } from '../data/filaments';
import { DEFAULT_PROFILE, constraintsFor, limitsFor, normalizeProfile, type PrinterProfile } from '../lib/profile';
import { DEFAULT_FILTERS, matches, cycleProp, type Filters } from '../lib/filters';
import { PropPill } from './PropPill';
import { usePersistent, useCompare, MAX_COMPARE } from '../lib/store';
import { ProfileBar } from './ProfileBar';
import { FilterRail } from './FilterRail';
import { SpecCard } from './SpecCard';
import { FieldView, SortControl, sortRows, type Sort } from './FieldView';
import { SpecSheet } from './SpecSheet';
import { CompareView } from './CompareView';
import { AshbyView } from './AshbyView';
import { MatcherView } from './MatcherView';

type View = 'explorer' | 'ashby' | 'matcher' | 'compare';
const NAV: [View, string][] = [['explorer', 'Explorer'], ['ashby', 'Ashby chart'], ['matcher', 'Matcher'], ['compare', 'Compare']];
type Theme = 'system' | 'light' | 'dark';
const THEME_NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' };

export default function App() {
  const [theme, setTheme] = usePersistent<{ mode: Theme }>('fx.theme', { mode: 'system' });
  const [rawProfile, setProfile] = usePersistent<PrinterProfile>('fx.printer', (() => {
    // One-time migration from the v1 profile (boolean dryer, no printer id).
    try { const old = typeof localStorage !== 'undefined' && localStorage.getItem('fx.profile'); if (old) return normalizeProfile(JSON.parse(old)); } catch {}
    return DEFAULT_PROFILE;
  })());
  const profile = useMemo(() => normalizeProfile(rawProfile), [rawProfile]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [layout, setLayout] = usePersistent<{ v: 'field' | 'cards' }>('fx.layout', { v: 'field' });
  const [sort, setSort] = useState<Sort>({ key: 'heat', dir: -1 });
  const [compare, setCompare] = useCompare();
  const q = typeof window !== 'undefined' ? new URLSearchParams(location.search) : null;
  const [view, setViewRaw] = useState<View>(() => (NAV.find(([v]) => v === q?.get('v'))?.[0] ?? 'explorer'));
  const [openId, setOpenId] = useState<string | null>(() => (q?.get('m') && byId[q.get('m')!] ? q.get('m') : null));
  const [focusId, setFocusId] = useState<string | null>(null);
  const setView = (v: View) => { setViewRaw(v); scrollTo(0, 0); };

  useEffect(() => {
    const url = new URL(location.href);
    view === 'explorer' ? url.searchParams.delete('v') : url.searchParams.set('v', view);
    openId ? url.searchParams.set('m', openId) : url.searchParams.delete('m');
    history.replaceState(null, '', url);
  }, [view, openId]);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (theme.mode === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme.mode;
  }, [theme.mode]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = document.activeElement?.tagName;
      if (e.key === '/' && t !== 'INPUT' && t !== 'SELECT') { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === 'Escape' && document.activeElement === searchRef.current) searchRef.current?.blur();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const rows = useMemo(() => filaments.map((f) => { const limits = limitsFor(f, profile); return { f, limits, blocked: limits.map((l) => l.text) }; }), [profile]);
  const printable = rows.filter((r) => !r.blocked.length).length;
  const visible = sortRows(
    rows.filter((r) => matches(r.f, filters) && !(profile.overLimit === 'hide' && r.blocked.length)),
    sort,
  );
  // Printable first, then the rest — so dimmed rows never interleave with real options.
  const ordered = [...visible.filter((r) => !r.blocked.length), ...visible.filter((r) => r.blocked.length)];
  const blockedCount = visible.length - visible.filter((r) => !r.blocked.length).length;

  const toggleCompare = (id: string) => setCompare((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const reachable = rows.filter((r) => !(profile.overLimit === 'hide' && r.blocked.length));
  const blockedOf = (f: { id: string }) => rows.find((r) => r.f.id === f.id)?.blocked ?? [];
  const open = openId ? byId[openId] : null;
  const ThemeIcon = theme.mode === 'system' ? Monitor : theme.mode === 'light' ? Sun : Moon;

  return (
    <div className="app">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="Filament Explorer, home">
          <span className="glyph" aria-hidden><i /><i /><i /></span>
          Filament Explorer
        </a>
        <nav className="nav" aria-label="Sections">
          {NAV.map(([id, label]) => (
            <button key={id} className="nav-tab" aria-current={view === id ? 'page' : undefined} onClick={() => setView(id)}>
              {label}
              {id === 'compare' && compare.length > 0 && <span className="nav-count">{compare.length}</span>}
            </button>
          ))}
        </nav>
        <SearchBox value={filters.query} onChange={(query) => setFilters({ ...filters, query })} live={view === 'explorer'}
          onOpen={setOpenId} onShowAll={() => setView('explorer')} inputRef={searchRef}
          activeProps={filters.props.map((p) => p.id)}
          onProp={(id) => { setFilters({ ...filters, query: '', props: [...filters.props.filter((p) => p.id !== id), { id }] }); setView('explorer'); }} />
        <button className="icon-btn" onClick={() => setTheme({ mode: THEME_NEXT[theme.mode] })}
          aria-label={`Appearance: ${theme.mode}. Switch to ${THEME_NEXT[theme.mode]}`} title={`Appearance: ${theme.mode}`}>
          <ThemeIcon size={16} />
        </button>
      </header>

      <ProfileBar profile={profile} onChange={setProfile} printable={printable} total={filaments.length} />

      {view === 'explorer' && <div className="body">
        <FilterRail filters={filters} onChange={setFilters} />
        <main className="main">
          <div className="toolbar">
            <p className="count">
              <b>{visible.length}</b> {visible.length === 1 ? 'material' : 'materials'}
              {blockedCount > 0 && <span className="count-blocked"> · {blockedCount} out of reach</span>}
            </p>
            {filters.props.length > 0 && (
              <div className="active-props" aria-label="Property filters">
                {filters.props.map((p) => (
                  <PropPill key={p.id} id={p.id} size="sm" state={p.not ? 'not' : 'has'}
                    onClick={() => setFilters({ ...filters, props: cycleProp(filters.props, p.id) })}
                    onRemove={() => setFilters({ ...filters, props: filters.props.filter((q) => q.id !== p.id) })} />
                ))}
              </div>
            )}
            <div className="toolbar-r">
            <SortControl sort={sort} onSort={setSort} layout={layout.v} />
            <div className="seg" role="radiogroup" aria-label="Layout">
              <button role="radio" aria-checked={layout.v === 'field'} onClick={() => setLayout({ v: 'field' })}><Rows3 size={14} />Ranges</button>
              <button role="radio" aria-checked={layout.v === 'cards'} onClick={() => setLayout({ v: 'cards' })}><LayoutGrid size={14} />Cards</button>
            </div>
            </div>
          </div>
          {ordered.length === 0 ? (
            <div className="empty">
              <p>Nothing matches.</p>
              <button className="reset" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</button>
            </div>
          ) : layout.v === 'field' ? (
            <FieldView rows={ordered} sort={sort} onSort={setSort} compare={compare} onCompare={toggleCompare} onOpen={setOpenId} />
          ) : (
            <div className="cards">
              {ordered.map(({ f, blocked, limits }) => (
                <SpecCard key={f.id} f={f} blocked={blocked} limits={limits} inTray={compare.includes(f.id)} onCompare={() => toggleCompare(f.id)} onOpen={() => setOpenId(f.id)} />
              ))}
            </div>
          )}
        </main>
      </div>}

      {view === 'ashby' && <div className="page"><AshbyView rows={reachable} focusId={focusId} onOpen={setOpenId} onCompare={toggleCompare} compare={compare} /></div>}
      {view === 'matcher' && <div className="page"><MatcherView rows={rows} compare={compare} onCompare={toggleCompare} onOpen={setOpenId} /></div>}
      {view === 'compare' && <div className="page"><CompareView ids={compare} onRemove={toggleCompare} onAdd={toggleCompare} onOpen={setOpenId} blockedOf={blockedOf} /></div>}

      {open && (
        <SpecSheet f={open} blocked={blockedOf(open)} limits={rows.find((r) => r.f.id === open.id)?.limits ?? []} inTray={compare.includes(open.id)} onCompare={() => toggleCompare(open.id)}
          onClose={() => setOpenId(null)} onOpen={setOpenId} onPlot={() => { setFocusId(open.id); setOpenId(null); setView('ashby'); }} />
      )}

      {compare.length > 0 && view !== 'compare' && (
        <footer className="tray" aria-label="Compare tray">
          <span className="tray-label">Compare</span>
          <ul className="tray-items">
            {compare.map((id) => (
              <li key={id} data-family={byId[id]?.family}>
                <span className="fam-band" aria-hidden />
                {byId[id]?.name}
                <button aria-label={`Remove ${byId[id]?.name}`} onClick={() => toggleCompare(id)}><X size={13} /></button>
              </li>
            ))}
            {Array.from({ length: MAX_COMPARE - compare.length }, (_, i) => <li key={`e${i}`} className="tray-empty" aria-hidden />)}
          </ul>
          <button className="btn primary" disabled={compare.length < 2} onClick={() => setView('compare')}>
            {compare.length < 2 ? 'Pick one more' : `Compare ${compare.length}`}
          </button>
        </footer>
      )}
    </div>
  );
}
