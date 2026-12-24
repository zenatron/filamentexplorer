import { memo } from 'react';
import { Check, Plus } from 'lucide-react';
import { useGrowing } from '../lib/grow';
import type { Filament } from '../data/types';
import { matchedVariant } from '../lib/filters';
import { AXES } from '../lib/scales';
import { limitSummary, type Limit } from '../lib/profile';
import { Band } from './Band';

export const fmtRange = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);

export { ToxicMark, Hazards } from './PrintIcons';
import { Hazards } from './PrintIcons';

interface Props { hit?: string; f: Filament; blocked: string[]; limits?: Limit[]; inTray: boolean; onCompare: (id: string) => void; onOpen: (id: string) => void }

const SpecCard = memo(function SpecCard({ f, blocked, limits = [], inTray, onCompare, onOpen, hit }: Props) {
  return (
    <article className="card" data-family={f.family} data-blocked={blocked.length > 0 || undefined}>
      <header className="card-head">
        <span className="fam-band" aria-hidden />
        <button className="card-title" onClick={() => onOpen(f.id)}>
          <h3>{f.name}</h3>
          {hit ? <p className="fc-hit">Sold as {hit}</p> : <p title={f.chemicalName}>{f.chemicalName}</p>}
        </button>
        <button className="add" aria-pressed={inTray} onClick={() => onCompare(f.id)} aria-label={inTray ? `Remove ${f.name} from compare` : `Add ${f.name} to compare`}>
          {inTray ? <Check size={14} strokeWidth={2.5} /> : <Plus size={14} />}
        </button>
      </header>
      <p className="card-summary">{f.summary}</p>
      <dl className="card-bands">
        {AXES.map((a) => (
          <div key={a.key}><dt>{a.label}</dt><dd><Band axis={a} f={f} /></dd></div>
        ))}
      </dl>
      <footer className="card-foot">
        <span className="fc-temp" data-short={limits.some((l) => l.kind === 'nozzle') || undefined}>{fmtRange(...f.print.nozzle)}° nozzle</span>
        <span className="pips" aria-label={`Difficulty ${f.ratings.difficulty} of 10`}>
          {Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < f.ratings.difficulty || undefined} />)}
        </span>
        <Hazards f={f} words />
        {limits.length > 0 && <p className="card-limit" title={blocked.join('\n')}>{limitSummary(limits)}</p>}
      </footer>
    </article>
  );
});

export function CardGrid({ rows, compare, query, onCompare, onOpen }: { rows: { f: Filament; blocked: string[]; limits?: Limit[] }[]; compare: string[]; query: string; onCompare: (id: string) => void; onOpen: (id: string) => void }) {
  const { shown, list, rest } = useGrowing(rows.length);
  return (
    <>
      <div className="cards" ref={list}>
        {rows.slice(0, shown).map(({ f, blocked, limits }) => (
          <SpecCard key={f.id} f={f} blocked={blocked} limits={limits} hit={matchedVariant(f, query)?.name} inTray={compare.includes(f.id)} onCompare={onCompare} onOpen={onOpen} />
        ))}
      </div>
      <div ref={rest} aria-hidden />
    </>
  );
}
