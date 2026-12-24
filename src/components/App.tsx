import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Sun, Moon, Monitor, Rows3, LayoutGrid, SlidersHorizontal, X } from 'lucide-react';
import { SearchBox } from './SearchBox';
import { filaments, byId } from '../data/filaments';
import { DEFAULT_PROFILE, constraintsFor, limitsFor, normalizeProfile, type PrinterProfile } from '../lib/profile';
import { DEFAULT_FILTERS, activeFilters, matches, cycleProp, type Filters } from '../lib/filters';
import { useNav, type View } from '../lib/nav';
import { sortRows, type Sort } from '../lib/sort';
import { PropPill } from './PropPill';
import { useStable } from '../lib/hooks';
import { usePersistent, useCompare, MAX_COMPARE } from '../lib/store';
import { ProfileBar } from './ProfileBar';
import { FilterPanel, FilterRail } from './FilterRail';
import { EmptyState } from './EmptyState';
import { CardGrid } from './SpecCard';
import { FieldView, SortControl } from './FieldView';
import { SpecSheet } from './SpecSheet';
import { CompareView } from './CompareView';
import { MatcherView } from './MatcherView';

/** The chart brings its own drawing library, so it loads after the list is up. */
const loadChart = () => import('./AshbyView');
const AshbyView = lazy(() => loadChart().then((m) => ({ default: m.AshbyView })));

const NAV: [View, string][] = [['explorer', 'Explorer'], ['ashby', 'Ashby chart'], ['matcher', 'Matcher'], ['compare', 'Compare']];
type Theme = 'system' | 'light' | 'dark';
const THEMES: [Theme, string][] = [['system', 'Match system'], ['light', 'Light'], ['dark', 'Dark']];

/** The logo printing itself, while something loads. index.astro has the same mark for the first load. */
const Printing = () => <div className="boot" role="status" aria-label="Loading"><span className="glyph" aria-hidden><i /><i /><i /></span></div>;

export default function App() {
  const [theme, setTheme] = usePersistent<{ mode: Theme }>('fx.theme', { mode: 'system' });
  const [rawProfile, setProfile] = usePersistent<PrinterProfile>('fx.printer', (() => {
    // One-time migration from the v1 profile (boolean dryer, no printer id).
    try { const old = typeof localStorage !== 'undefined' && localStorage.getItem('fx.profile'); if (old) return normalizeProfile(JSON.parse(old)); } catch {}
    return DEFAULT_PROFILE;
  })());
  const profile = useMemo(() => normalizeProfile(rawProfile), [rawProfile]);
  const [layout, setLayout] = usePersistent<{ v: 'field' | 'cards' }>('fx.layout', { v: 'field' });
  const [compare, setCompare] = useCompare();
  const { view, openId, filters, sort, panel, go, closeSheet, openPanel, closePanel } = useNav(compare);
  const setFilters = (f: Filters) => go({ filters: f });
  const setSort = (s: Sort) => go({ sort: s });
  const setOpenId = useStable((id: string) => go({ openId: id }));
  const [focusId, setFocusId] = useState<string | null>(null);
  const setView = (v: View) => { go({ view: v }); scrollTo(0, 0); };
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (theme.mode === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme.mode;
  }, [theme.mode]);
  useEffect(() => { const t = setTimeout(() => loadChart().catch(() => {}), 1500); return () => clearTimeout(t); }, []);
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
  const passing = (x: Filters) => rows.filter((r) => matches(r.f, x) && !(profile.overLimit === 'hide' && r.blocked.length));
  const shownWith = (x: Filters) => passing(x).length;
  const visible = sortRows(passing(filters), sort);
  const filterCount = activeFilters({ ...filters, query: '' }).length;
  // Printable first, then the rest — so dimmed rows never interleave with real options.
  const ordered = [...visible.filter((r) => !r.blocked.length), ...visible.filter((r) => r.blocked.length)];
  const blockedCount = visible.length - visible.filter((r) => !r.blocked.length).length;

  const toggleCompare = useStable((id: string) => setCompare((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])));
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
          onProp={(id) => go({ view: 'explorer', filters: { ...filters, query: '', props: [...filters.props.filter((p) => p.id !== id), { id }] } })} />
        <label className="icon-btn theme-pick" title="Appearance">
          <ThemeIcon size={16} aria-hidden />
          <select aria-label="Appearance" value={theme.mode} onChange={(e) => setTheme({ mode: e.target.value as Theme })}>
            {THEMES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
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
            <button className="filters-btn" onClick={openPanel} aria-haspopup="dialog"><SlidersHorizontal size={14} aria-hidden />Filters{filterCount > 0 && <span className="nav-count">{filterCount}</span>}</button>
            <SortControl sort={sort} onSort={setSort} layout={layout.v} />
            <div className="seg" role="radiogroup" aria-label="Layout">
              <button role="radio" aria-checked={layout.v === 'field'} aria-label="Ranges" onClick={() => setLayout({ v: 'field' })}><Rows3 size={14} aria-hidden /><span>Ranges</span></button>
              <button role="radio" aria-checked={layout.v === 'cards'} aria-label="Cards" onClick={() => setLayout({ v: 'cards' })}><LayoutGrid size={14} aria-hidden /><span>Cards</span></button>
            </div>
            </div>
          </div>
          {ordered.length === 0 ? (
            <EmptyState filters={filters} count={shownWith} hidden={profile.overLimit === 'hide' ? rows.filter((r) => r.blocked.length > 0 && matches(r.f, filters)).length : 0}
              onChange={setFilters} onShowBlocked={() => setProfile({ ...profile, overLimit: 'dim' })} />
          ) : layout.v === 'field' ? (
            <FieldView rows={ordered} sort={sort} onSort={setSort} compare={compare} onCompare={toggleCompare} onOpen={setOpenId} query={filters.query} />
          ) : (
            <CardGrid rows={ordered} query={filters.query} compare={compare} onCompare={toggleCompare} onOpen={setOpenId} />
          )}
        </main>
      </div>}

      {view === 'ashby' && <div className="page"><Suspense fallback={<Printing />}><AshbyView rows={reachable} focusId={focusId} onOpen={setOpenId} onCompare={toggleCompare} compare={compare} /></Suspense></div>}
      {view === 'matcher' && <div className="page"><MatcherView rows={rows} compare={compare} onCompare={toggleCompare} onOpen={setOpenId} /></div>}
      {view === 'compare' && <div className="page"><CompareView ids={compare} onRemove={toggleCompare} onAdd={toggleCompare} onOpen={setOpenId} blockedOf={blockedOf} /></div>}

      {open && (
        <SpecSheet f={open} blocked={blockedOf(open)} limits={rows.find((r) => r.f.id === open.id)?.limits ?? []} inTray={compare.includes(open.id)} onCompare={() => toggleCompare(open.id)}
          onClose={closeSheet} onOpen={setOpenId} onPlot={() => { setFocusId(open.id); go({ openId: null, view: 'ashby' }); scrollTo(0, 0); }} />
      )}

      {panel && <FilterPanel filters={filters} onChange={setFilters} count={visible.length} onClose={closePanel} />}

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
