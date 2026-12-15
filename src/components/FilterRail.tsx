import { useEffect, useRef } from 'react';
import { FAMILIES, type Family } from '../data/types';
import { filaments } from '../data/filaments';
import { TAGS, cycleProp, type Filters } from '../lib/filters';
import { PRINT_ICONS } from './PrintIcons';
import { PropPill } from './PropPill';

const COST_STEPS = [25, 35, 50, 75, 100, 200, 1000];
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

export function FilterRail({ filters: x, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const railRef = useFitToViewport();
  const counts = filaments.reduce<Record<string, number>>((a, f) => ((a[f.family] = (a[f.family] || 0) + 1), a), {});
  const fams = (Object.keys(FAMILIES) as Family[]).filter((k) => counts[k]);
  const solo = (k: Family) => onChange({ ...x, families: x.families.length === 1 && x.families[0] === k ? [] : [k] });
  const toggle = (k: Family) => {
    const cur = x.families.length ? x.families : fams;
    const next = cur.includes(k) ? cur.filter((q) => q !== k) : [...cur, k];
    onChange({ ...x, families: next.length === fams.length ? [] : next });
  };
  const active = (k: Family) => !x.families.length || x.families.includes(k);
  const dirty = x.families.length || x.tags.length || x.props.length || x.maxCost < 1000 || x.minHdt > 0;
  return (
    <aside className="rail" aria-label="Filters" ref={railRef}>
      <div className="rail-group">
        <h2>Family</h2>
        <ul className="fams">
          {fams.map((k) => (
            <li key={k} data-family={k} data-off={!active(k) || undefined}>
              <button className="fam" aria-pressed={active(k)} onClick={(e) => (e.shiftKey || e.altKey ? solo(k) : toggle(k))} title="Shift- or Option-click to show only this family">
                <span className="fam-band" aria-hidden />
                <span className="fam-name">{FAMILIES[k].label}</span>
                <span className="fam-count">{counts[k]}</span>
              </button>
            </li>
          ))}
        </ul>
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
        </div>
      </div>

      <div className="rail-group rail-props">
        <h2>Printing &amp; properties</h2>
        <p className="rail-hint">Click once to require, twice to exclude.</p>
        <div className="tags">
          {PRINT_ICONS.map((i) => {
            const p = x.props.find((q) => q.id === i.id);
            return <PropPill key={i.id} id={i.id} state={p ? (p.not ? 'not' : 'has') : 'off'} onClick={() => onChange({ ...x, props: cycleProp(x.props, i.id) })} />;
          })}
        </div>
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
            {COST_STEPS.map((v) => <option key={v} value={v}>{v >= 1000 ? 'any price' : `$${v} / kg`}</option>)}
          </select>
        </label>
      </div>

      {dirty ? <button className="reset" onClick={() => onChange({ ...x, families: [], tags: [], props: [], maxCost: 1000, minHdt: 0, minUv: 1 })}>Clear filters</button> : null}
    </aside>
  );
}
