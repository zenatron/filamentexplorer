import { X } from 'lucide-react';
import { MAX_COMPARE } from '../lib/store';
import { FAMILIES, type Filament } from '../data/types';
import { byId } from '../data/filaments';
import { metric, position, fmt, type Axis } from '../lib/scales';
import { Band } from './Band';
import { fmtRange, ToxicMark } from './SpecCard';
import { MaterialPicker } from './MaterialPicker';
import { InfoTip } from './InfoTip';

const DASH = ['', '7 4', '2 3', '9 3 2 3', '14 3 2 3 2 3', '1 4'];
const SLOT = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Normalised 0–1 scores for the radar. Heat falls back to max use temp for elastomers (no HDT). */
export function radarScores(f: Filament) {
  const pos = (k: string) => { const a = metric(k); const r = a.get(f); return r ? position(a, r[1]) : a.nullAs === 'max' ? 1 : 0; };
  return {
    Strength: pos('strength'),
    Stiffness: pos('stiffness'),
    Toughness: pos('toughness'),
    Heat: f.thermal.hdt ? pos('heat') : position(metric('maxUse'), f.thermal.maxUse) * 0.8,
    'Ease': (10 - f.ratings.difficulty) / 9,
    Value: 1 - pos('cost'),
  };
}

function Radar({ items }: { items: Filament[] }) {
  const size = 400, c = size / 2, R = 128;
  const keys = Object.keys(radarScores(items[0]));
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / keys.length;
    return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v];
  };
  return (
    <svg className="radar" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Radar chart comparing ${items.map((f) => f.name).join(', ')}`}>
      {[0.25, 0.5, 0.75, 1].map((r) => (
        <polygon key={r} points={keys.map((_, i) => pt(i, r).join(',')).join(' ')} className="radar-ring" />
      ))}
      {keys.map((k, i) => {
        const [x, y] = pt(i, 1);
        const [lx, ly] = pt(i, 1.17);
        return (
          <g key={k}>
            <line x1={c} y1={c} x2={x} y2={y} className="radar-spoke" />
            <text x={lx} y={ly} className="radar-label" textAnchor={Math.abs(lx - c) < 4 ? 'middle' : lx > c ? 'start' : 'end'} dominantBaseline="middle">{k}</text>
          </g>
        );
      })}
      {items.map((f, s) => {
        const sc = Object.values(radarScores(f));
        const pts = sc.map((v, i) => pt(i, Math.max(v, 0.03)));
        return (
          <g key={f.id} data-family={f.family} className="radar-series">
            <polygon points={pts.map((p) => p.join(',')).join(' ')} strokeDasharray={DASH[s]} />
            {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} />)}
          </g>
        );
      })}
    </svg>
  );
}

type RowDef = { label: string; help?: string; axis?: Axis; value: (f: Filament) => number | null; text: (f: Filament) => React.ReactNode; better?: 'high' | 'low' | 'neither' };
const A = (k: string, label?: string): RowDef => {
  const a = metric(k);
  return {
    label: label ?? a.label, help: k, axis: a, better: a.better,
    value: (f) => { const r = a.get(f); return r ? r[1] : a.nullAs === 'max' ? Infinity : null; },
    text: (f) => { const r = a.get(f); return r ? <>{fmt(a, r[1])} <small>{a.unit}</small></> : a.nullLabel; },
  };
};
const ROWS: { group: string; rows: RowDef[] }[] = [
  { group: 'Mechanical', rows: [A('strength', 'Strength (XY)'), A('strengthZ'), A('stiffness'), A('elongation'), A('toughness')] },
  { group: 'Thermal', rows: [A('heat', 'Heat deflection'), A('maxUse')] },
  { group: 'Practical', rows: [A('cost'), A('density'), A('difficulty')] },
  {
    group: 'Ratings (editorial)', rows: [
      { label: 'UV resistance', help: 'uv', better: 'high', value: (f) => f.ratings.uv, text: (f) => `${f.ratings.uv} / 10` },
      { label: 'Chemical resistance', help: 'chemical', better: 'high', value: (f) => f.ratings.chemical, text: (f) => `${f.ratings.chemical} / 10` },
      { label: 'Creep resistance', help: 'creep', better: 'high', value: (f) => f.ratings.creep, text: (f) => `${f.ratings.creep} / 10` },
      { label: 'Layer adhesion', help: 'layerAdhesion', better: 'high', value: (f) => f.ratings.layerAdhesion, text: (f) => `${f.ratings.layerAdhesion} / 10` },
      { label: 'Warping', help: 'warping', better: 'low', value: (f) => f.ratings.warping, text: (f) => `${f.ratings.warping} / 10` },
    ],
  },
  {
    group: 'Printing', rows: [
      { label: 'Nozzle', help: 'nozzle', value: () => null, text: (f) => `${fmtRange(...f.print.nozzle)} °C` },
      { label: 'Bed', help: 'bed', value: () => null, text: (f) => `${fmtRange(...f.print.bed)} °C` },
      { label: 'Chamber', help: 'chamber', value: () => null, text: (f) => ({ open: 'Not needed', passive: 'Enclosure', active: 'Heated' })[f.print.chamber.type] },
      { label: 'Hardened nozzle', value: () => null, text: (f) => (f.print.hardenedNozzle ? 'Required' : 'No') },
      { label: 'Drying', help: 'drying', value: () => null, text: (f) => `${f.print.drying.temp} °C · ${f.print.drying.hours} h` },
      { label: 'Fumes', value: () => null, text: (f) => (f.env.fumes.level === 'high' || f.env.fumes.level === 'extreme' ? <span className="toxic-inline"><ToxicMark size={14} />Toxic</span> : f.env.fumes.level === 'moderate' ? 'Ventilate' : 'Low') },
    ],
  },
];

interface Props { ids: string[]; onRemove: (id: string) => void; onAdd: (id: string) => void; onOpen: (id: string) => void; blockedOf: (f: Filament) => string[] }

export function CompareView({ ids, onRemove, onAdd, onOpen, blockedOf }: Props) {
  const items = ids.map((id) => byId[id]).filter(Boolean);
  const picker = items.length < MAX_COMPARE
    ? <MaterialPicker exclude={ids} onPick={onAdd} blockedOf={blockedOf} placeholder={items.length ? 'Add another material…' : 'Search materials to compare…'} />
    : <p className="muted small">Six is the limit. Remove one to add another.</p>;
  if (items.length < 2) {
    return (
      <section className="view-empty">
        <h1>Compare materials</h1>
        <p>Search for two to six materials, or pin them with the <b>+</b> button anywhere in the app.</p>
        {items.length === 1 && <p className="muted">{items[0].name} is pinned. Pick one more.</p>}
        {picker}
      </section>
    );
  }
  const cols = `minmax(150px, 200px) repeat(${items.length}, minmax(140px, 1fr))`;
  return (
    <section className="compare">
      <div className="compare-top">
        <div className="compare-legend">
          <h1>Compare</h1>
          <ul>
            {items.map((f, s) => (
              <li key={f.id} data-family={f.family}>
                <svg width="28" height="10" aria-hidden><line x1="1" y1="5" x2="27" y2="5" strokeDasharray={DASH[s]} className="legend-line" /></svg>
                <span className="slot">{SLOT[s]}</span>
                <button className="link" onClick={() => onOpen(f.id)}>{f.name}</button>
                {blockedOf(f).length > 0 && <span className="blocked-reason">{blockedOf(f)[0]}</span>}
                <button className="icon-btn sm" onClick={() => onRemove(f.id)} aria-label={`Remove ${f.name}`}><X size={14} /></button>
              </li>
            ))}
          </ul>
          {picker}
          <p className="muted small">Radar scores are each property’s position on the shared scale (log where noted). Ease = 10 − difficulty. Value = cheaper is further out.</p>
        </div>
        <Radar items={items} />
      </div>

      <div className="ctable" role="table" style={{ ['--ccols' as any]: cols }}>
        <div className="ct-head" role="row">
          <span role="columnheader"><span className="props-key">Properties<InfoTip k="legend" label="all properties" wide /></span></span>
          {items.map((f, s) => <span role="columnheader" key={f.id} data-family={f.family}><span className="slot">{SLOT[s]}</span>{f.name}</span>)}
        </div>
        {ROWS.map((g) => (
          <div key={g.group} role="rowgroup">
            <div className="ct-group" role="row"><span role="cell">{g.group}</span></div>
            {g.rows.map((r) => {
              const vals = items.map((f) => r.value(f));
              const valid = vals.filter((v): v is number => v !== null);
              const best = r.better && r.better !== 'neither' && valid.length > 1 && new Set(valid).size > 1 ? (r.better === 'high' ? Math.max(...valid) : Math.min(...valid)) : null;
              return (
                <div className="ct-row" role="row" key={r.label}>
                  <span role="rowheader" className="ct-label">{r.label}{r.help && <InfoTip k={r.help} label={r.label} />}{r.better && <small className="ct-dir">{r.better === 'high' ? '↑ higher is better' : r.better === 'low' ? '↓ lower is better' : '↔ trade-off'}</small>}</span>
                  {items.map((f, i) => (
                    <span role="cell" key={f.id} className="ct-cell" data-family={f.family} data-best={best !== null && vals[i] === best || undefined}>
                      <span className="ct-val">{r.text(f)}{best !== null && vals[i] === best && <span className="best-tag">Best</span>}</span>
                      {r.axis && <Band axis={r.axis} f={f} showValue={false} />}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
