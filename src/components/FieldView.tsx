import { Check, Plus, ArrowDown, ArrowUp } from 'lucide-react';
import { FAMILIES, type Filament } from '../data/types';
import { AXES, AXIS_NOTES, fmt, sortValue } from '../lib/scales';
import { fmtRange, Hazards } from './SpecCard';
import { Fragment } from 'react';
import { Band } from './Band';
import { limitSummary, type Limit } from '../lib/profile';
import { TriangleAlert } from 'lucide-react';
import { InfoTip } from './InfoTip';

export type Sort = { key: string; dir: 1 | -1 };
interface Props {
  rows: { f: Filament; blocked: string[]; limits?: Limit[] }[];
  sort: Sort;
  onSort: (s: Sort) => void;
  compare: string[];
  onCompare: (id: string) => void;
  onOpen: (id: string) => void;
}

export function sortRows<T extends { f: Filament }>(rows: T[], sort: Sort): T[] {
  if (sort.key === 'name') return [...rows].sort((a, b) => a.f.name.localeCompare(b.f.name) * sort.dir);
  if (sort.key === 'print') return [...rows].sort((a, b) => (a.f.ratings.difficulty - b.f.ratings.difficulty) * sort.dir);
  const axis = AXES.find((a) => a.key === sort.key);
  if (!axis) return rows;
  return [...rows].sort((a, b) => {
    const va = sortValue(axis, a.f), vb = sortValue(axis, b.f);
    if (va === vb) return 0;
    if (!isFinite(va) && !isFinite(vb)) return 0;
    return (va > vb ? 1 : -1) * sort.dir;
  });
}

function SortHead({ id, label, sort, onSort, children, defaultDir = -1, info }: { id: string; label: string; sort: Sort; onSort: (s: Sort) => void; children?: React.ReactNode; defaultDir?: 1 | -1; info?: string }) {
  const active = sort.key === id;
  return (
    <div className="fh" role="columnheader" aria-sort={active ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
      <span className="fh-top">
        <button className="fh-btn" data-active={active || undefined} onClick={() => onSort({ key: id, dir: active ? (-sort.dir as 1 | -1) : defaultDir })}>
          {label}
          {active && (sort.dir > 0 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
        </button>
        {info && <InfoTip k={info} wide={info === 'printing'} />}
      </span>
      {children}
    </div>
  );
}

export function FieldView({ rows, sort, onSort, compare, onCompare, onOpen }: Props) {
  return (
    <div className="field" role="table" aria-label="Materials">
      <div className="field-head" role="row">
        <SortHead id="name" label="Material" sort={sort} onSort={onSort} defaultDir={1}><span className="props-key">Properties<InfoTip k="legend" label="all properties" wide /></span></SortHead>
        {AXES.map((a) => (
          <SortHead key={a.key} id={a.key} label={a.label} sort={sort} onSort={onSort} defaultDir={a.better === 'low' ? 1 : -1} info={a.key}>
            <span className="fh-axis" title={AXIS_NOTES[a.key]}>
              <span>{fmt(a, a.domain[0])}</span>
              <span className="fh-unit">{a.unit}</span>
              <span>{fmt(a, a.domain[1])}</span>
            </span>
          </SortHead>
        ))}
        <SortHead id="print" label="Printing" sort={sort} onSort={onSort} defaultDir={1} info="printing" />
        <div role="columnheader" className="fh"><span className="sr-only">Compare</span></div>
      </div>
      {rows.map(({ f, blocked, limits = [] }, i) => {
        const inTray = compare.includes(f.id);
        const firstBlocked = blocked.length > 0 && (i === 0 || rows[i - 1].blocked.length === 0);
        return (
          <Fragment key={f.id}>
          {firstBlocked && <div className="field-divider" role="row"><span role="cell">Out of reach for your printer</span></div>}
          <div className="field-row" role="row" data-family={f.family} data-blocked={blocked.length > 0 || undefined}>
            <div className="fc-name" role="cell">
              <span className="fam-band" aria-hidden title={FAMILIES[f.family].label} />
              <button className="fc-name-text" onClick={() => onOpen(f.id)} aria-label={`${f.name}, ${f.chemicalName}, ${FAMILIES[f.family].label}${blocked.length ? `. ${blocked.join(', ')}` : ''}. Open datasheet`}>
                <b>{f.name}{blocked.length > 0 && <span className="fc-warn-ico" title={blocked.join('\n')}><TriangleAlert size={13} aria-hidden /></span>}</b>
                <span className="fc-sub" data-full={f.chemicalName}><span className="fc-full">{f.chemicalName}</span></span>
              </button>
            </div>
            {AXES.map((a) => (
              <div role="cell" className="fc-band" key={a.key}><span className="fc-label">{a.label}</span><Band axis={a} f={f} /></div>
            ))}
            <div role="cell" className="fc-print" data-limited={blocked.length > 0 || undefined}>
              <span className="fc-print-top">
                <span className="fc-temp" data-short={limits.some((l) => l.kind === 'nozzle') || undefined}>{fmtRange(...f.print.nozzle)}°</span>
                <span className="pips" aria-label={`Difficulty ${f.ratings.difficulty} of 10`}>
                  {Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < f.ratings.difficulty || undefined} />)}
                </span>
                <Hazards f={f} size={13} />
              </span>
              {limits.length > 0 && <span className="fc-limit" title={blocked.join('\n')}>{limitSummary(limits)}</span>}
            </div>
            <div role="cell" className="fc-act">
              <button className="add" aria-pressed={inTray} onClick={() => onCompare(f.id)} aria-label={inTray ? `Remove ${f.name} from compare` : `Add ${f.name} to compare`}>
                {inTray ? <Check size={14} strokeWidth={2.5} /> : <Plus size={14} />}
              </button>
            </div>
          </div>
          </Fragment>
        );
      })}
    </div>
  );
}

const SORT_KEYS: { id: string; label: string; defaultDir: 1 | -1 }[] = [
  { id: 'name', label: 'Name', defaultDir: 1 },
  ...AXES.map((a) => ({ id: a.key, label: a.label, defaultDir: (a.better === 'low' ? 1 : -1) as 1 | -1 })),
  { id: 'print', label: 'Print difficulty', defaultDir: 1 },
];

/** Sort picker for layouts without clickable column heads (cards, and the stacked table on narrow screens). */
export function SortControl({ sort, onSort, layout }: { sort: Sort; onSort: (s: Sort) => void; layout: 'field' | 'cards' }) {
  const asc = sort.dir > 0;
  return (
    <div className="sort-ctl" data-layout={layout}>
      <label>
        <span className="sort-lbl">Sort</span>
        <select value={sort.key} aria-label="Sort by"
          onChange={(e) => onSort({ key: e.target.value, dir: SORT_KEYS.find((k) => k.id === e.target.value)!.defaultDir })}>
          {SORT_KEYS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
      </label>
      <button className="sort-dir" onClick={() => onSort({ ...sort, dir: (-sort.dir) as 1 | -1 })}
        aria-label={`Sorted ${asc ? 'ascending' : 'descending'}. Reverse`} title={asc ? 'Ascending' : 'Descending'}>
        {asc ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
      </button>
    </div>
  );
}
