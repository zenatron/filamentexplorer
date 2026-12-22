import { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { AVAILABILITY, availabilityOf, FAMILIES, type Availability, type Family } from '../data/types';
import { filaments } from '../data/filaments';
import { ANY_COST, DEFAULT_FILTERS, NEED_PROPS, TAGS, activeFilters, cycleProp, type Filters } from '../lib/filters';
import { PRINT_ICONS } from './PrintIcons';
import { PropPill } from './PropPill';
import { useModal } from '../lib/modal';

const COST_STEPS = [25, 35, 50, 75, 100, 200, 500, ANY_COST];
const AVAIL = (Object.keys(AVAILABILITY) as Availability[]).map((k) => ({ k, n: filaments.filter((f) => availabilityOf(f) === k).length }));
const HDT_STEPS = [0, 60, 80, 100, 120, 150, 200, 250];

/** Keeps the sticky rail's height to what's actually visible below its top edge, so its bottom is always reachable. */
function useFitToViewport() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let raf = 0;
    const fit = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      if (getComputedStyle(el).position !== 'sticky') { el.style.maxHeight = ''; return; }
      const top = Math.max(el.getBoundingClientRect().top, 16);
      el.style.maxHeight = `${innerHeight - top - 16}px`;
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(fit); };
    fit();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => { removeEventListener('scroll', queue); removeEventListener('resize', queue); cancelAnimationFrame(raf); };
  }, []);
  return ref;
}

interface RailProps { filters: Filters; onChange: (f: Filters) => void }

export function FilterRail(props: RailProps) {
  return <aside className="rail" aria-label="Filters" ref={useFitToViewport()}><FilterGroups {...props} /></aside>;
}

/** Every filter in a bottom sheet, for phones, where the rail has no room. */
export function FilterPanel({ filters, onChange, count, onClose }: RailProps & { count: number; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, onClose);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="fpanel" role="dialog" aria-modal="true" aria-label="Filters" ref={ref} tabIndex={-1}>
        <div className="fpanel-bar"><b>Filters</b><button className="icon-btn" onClick={onClose} aria-label="Close filters"><X size={18} /></button></div>
        <div className="fpanel-body"><FilterGroups filters={filters} onChange={onChange} open /></div>
        <div className="fpanel-foot"><button className="btn primary" onClick={onClose}>{count ? `Show ${count} ${count === 1 ? 'material' : 'materials'}` : 'Nothing matches'}</button></div>
      </div>
    </>
  );
}

function FilterGroups({ filters: x, onChange, open = false }: RailProps & { open?: boolean }) {
  const more = PRINT_ICONS.filter((i) => !NEED_PROPS.includes(i.id));
  const used = more.filter((i) => x.props.some((p) => p.id === i.id)).length;
  const [showMore, setShowMore] = useState(open || used > 0);
  const counts = filaments.reduce<Record<string, number>>((a, f) => ((a[f.family] = (a[f.family] || 0) + 1), a), {});
  const fams = (Object.keys(FAMILIES) as Family[]).filter((k) => counts[k]);
  const toggle = (k: Family) => {
    const next = x.families.includes(k) ? x.families.filter((q) => q !== k) : [...x.families, k];
    onChange({ ...x, families: next.length === fams.length ? [] : next });
  };
  const dirty = activeFilters({ ...x, query: '' }).length > 0;
  return (
    <>
      <div className="rail-group">
        <h2>Family</h2>
        <ul className="fams">
          {fams.map((k) => (
            <li key={k} data-family={k} data-off={(x.families.length > 0 && !x.families.includes(k)) || undefined}>
              <button className="fam" aria-pressed={x.families.includes(k)} onClick={() => toggle(k)}>
                <span className="fam-band" aria-hidden />
                <span className="fam-name">{FAMILIES[k].label}</span>
                <span className="fam-count">{counts[k]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="rail-group rail-avail">
        <h2>Availability</h2>
        <div className="tags">
          {AVAIL.map(({ k, n }) => {
            const on = x.availability.includes(k);
            return (
              <button key={k} className="tag" aria-pressed={on} title={AVAILABILITY[k].hint}
                onClick={() => onChange({ ...x, availability: on ? x.availability.filter((q) => q !== k) : [...x.availability, k] })}>{AVAILABILITY[k].label} <span className="tag-n">{n}</span></button>
            );
          })}
        </div>
      </div>

      <div className="rail-group">
        <h2>Needs to be</h2>
        <div className="tags">
          {TAGS.map((t) => {
            const on = x.tags.includes(t.id);
            return (
              <button key={t.id} className="tag" aria-pressed={on}
                onClick={() => onChange({ ...x, tags: on ? x.tags.filter((q) => q !== t.id) : [...x.tags, t.id] })}>{t.label}</button>
            );
          })}
          {NEED_PROPS.map((id) => {
            const p = x.props.find((q) => q.id === id), rest = x.props.filter((q) => q.id !== id);
            const on = !!p && !p.not;
            return (
              <button key={id} className="tag" aria-pressed={on} title={PRINT_ICONS.find((i) => i.id === id)!.legend}
                onClick={() => onChange({ ...x, props: on ? rest : [...rest, { id }] })}>{PRINT_ICONS.find((i) => i.id === id)!.word}</button>
            );
          })}
        </div>
      </div>

      <div className="rail-group rail-props">
        <h2><button className="rail-more" aria-expanded={showMore} onClick={() => setShowMore(!showMore)}>Printing &amp; properties{used > 0 && <span className="nav-count">{used}</span>}<ChevronDown size={14} aria-hidden /></button></h2>
        {showMore && <><p className="rail-hint">{open ? 'Tap' : 'Click'} once to require, twice to exclude.</p>
        <div className="tags">
          {more.map((i) => {
            const p = x.props.find((q) => q.id === i.id);
            return <PropPill key={i.id} id={i.id} state={p ? (p.not ? 'not' : 'has') : 'off'} onClick={() => onChange({ ...x, props: cycleProp(x.props, i.id) })} />;
          })}
        </div></>}
      </div>

      <div className="rail-group">
        <h2>Limits</h2>
        <label className="limit">
          <span>Survive at least</span>
          <select value={x.minHdt} onChange={(e) => onChange({ ...x, minHdt: +e.target.value })}>
            {HDT_STEPS.map((v) => <option key={v} value={v}>{v ? `${v} °C` : 'any heat'}</option>)}
          </select>
        </label>
        <label className="limit">
          <span>Cost at most</span>
          <select value={x.maxCost} onChange={(e) => onChange({ ...x, maxCost: +e.target.value })}>
            {COST_STEPS.map((v) => <option key={v} value={v}>{v >= ANY_COST ? 'any price' : `$${v} / kg`}</option>)}
          </select>
        </label>
      </div>

      {dirty ? <button className="reset" onClick={() => onChange({ ...DEFAULT_FILTERS, query: x.query })}>Clear filters</button> : null}
    </>
  );
}
