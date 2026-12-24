import { Check, Plus, ArrowDown, ArrowUp } from 'lucide-react';
import { availabilityOf, FAMILIES, type Filament } from '../data/types';
import { matchedVariant } from '../lib/filters';
import { AXES, AXIS_NOTES, fmt } from '../lib/scales';
import { SORT_KEYS, type Sort } from '../lib/sort';
import { fmtRange, Hazards } from './SpecCard';
import { Fragment, memo } from 'react';
import { useGrowing } from '../lib/grow';
import { Band } from './Band';
import { limitSummary, type Limit } from '../lib/profile';
import { TriangleAlert } from 'lucide-react';
import { Select } from './Select';
import { InfoTip } from './InfoTip';

interface Props {
  rows: { f: Filament; blocked: string[]; limits?: Limit[] }[];
  sort: Sort;
  onSort: (s: Sort) => void;
  compare: string[];
  onCompare: (id: string) => void;
  onOpen: (id: string) => void;
  query?: string;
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

const NO_LIMITS: Limit[] = [];

/** One material. Memoized, so typing or adding to compare only redraws the rows that change. */
const FieldRow = memo(function FieldRow({ f, blocked, limits = NO_LIMITS, inTray, hit, onCompare, onOpen }: { f: Filament; blocked: string[]; limits?: Limit[]; inTray: boolean; hit?: string; onCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const gone = availabilityOf(f) === 'discontinued' ? 'Discontinued · ' : '';
  return (
    <div className="field-row" role="row" data-family={f.family} data-blocked={blocked.length > 0 || undefined}>
      <div className="fc-name" role="cell">
        <span className="fam-band" aria-hidden title={FAMILIES[f.family].label} />
        <button className="fc-name-text" onClick={() => onOpen(f.id)} aria-label={`${f.name}, ${f.chemicalName}, ${FAMILIES[f.family].label}${blocked.length ? `. ${blocked.join(', ')}` : ''}. Open datasheet`}>
          <b>{f.name}{blocked.length > 0 && <span className="fc-warn-ico" title={blocked.join('\n')}><TriangleAlert size={13} aria-hidden /></span>}</b>
          {hit
            ? <span className="fc-sub fc-hit" data-full={`${gone}Sold as ${hit}`}><span className="fc-full">{gone}Sold as {hit}</span></span>
            : <span className="fc-sub" data-full={gone + f.chemicalName}><span className="fc-full">{gone}{f.chemicalName}</span></span>}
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
  );
});

export function FieldView({ rows, sort, onSort, compare, onCompare, onOpen, query = '' }: Props) {
  const { shown, list, rest } = useGrowing(rows.length);
  return (
    <>
    <div className="field" role="table" aria-label="Materials" aria-rowcount={rows.length} ref={list}>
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
      {rows.slice(0, shown).map(({ f, blocked, limits }, i) => (
        <Fragment key={f.id}>
          {blocked.length > 0 && (i === 0 || rows[i - 1].blocked.length === 0) && <div className="field-divider" role="row"><span role="cell">Out of reach for your printer</span></div>}
          <FieldRow f={f} blocked={blocked} limits={limits} inTray={compare.includes(f.id)} hit={matchedVariant(f, query)?.name} onCompare={onCompare} onOpen={onOpen} />
        </Fragment>
      ))}
    </div>
    <div ref={rest} aria-hidden />
    </>
  );
}

/** Sort picker for layouts without clickable column heads (cards, and the stacked table on narrow screens). */
export function SortControl({ sort, onSort, layout }: { sort: Sort; onSort: (s: Sort) => void; layout: 'field' | 'cards' }) {
  const asc = sort.dir > 0;
  return (
    <div className="sort-ctl" data-layout={layout}>
      <label>
        <span className="sort-lbl">Sort</span>
        <Select value={sort.key} aria-label="Sort by"
          onChange={(e) => onSort({ key: e.target.value, dir: SORT_KEYS.find((k) => k.id === e.target.value)!.defaultDir })}>
          {SORT_KEYS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </Select>
      </label>
      <button className="sort-dir" onClick={() => onSort({ ...sort, dir: (-sort.dir) as 1 | -1 })}
        aria-label={`Sorted ${asc ? 'ascending' : 'descending'}. Reverse`} title={asc ? 'Ascending' : 'Descending'}>
        {asc ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
      </button>
    </div>
  );
}
