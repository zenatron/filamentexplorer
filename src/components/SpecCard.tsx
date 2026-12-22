import { Check, Plus } from 'lucide-react';
import type { Filament } from '../data/types';
import { matchedVariant } from '../lib/filters';
import { AXES } from '../lib/scales';
import { limitSummary, type Limit } from '../lib/profile';
import { Band } from './Band';

export const fmtRange = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);

export { ToxicMark, Hazards } from './PrintIcons';
import { Hazards } from './PrintIcons';

interface Props { query?: string; f: Filament; blocked: string[]; limits?: Limit[]; inTray: boolean; onCompare: () => void; onOpen: () => void }

export function SpecCard({ f, blocked, limits = [], inTray, onCompare, onOpen, query = '' }: Props) {
  const hit = matchedVariant(f, query);
  return (
    <article className="card" data-family={f.family} data-blocked={blocked.length > 0 || undefined}>
      <header className="card-head">
        <span className="fam-band" aria-hidden />
        <button className="card-title" onClick={onOpen}>
          <h3>{f.name}</h3>
          {hit ? <p className="fc-hit">Sold as {hit.name}</p> : <p title={f.chemicalName}>{f.chemicalName}</p>}
        </button>
        <button className="add" aria-pressed={inTray} onClick={onCompare} aria-label={inTray ? `Remove ${f.name} from compare` : `Add ${f.name} to compare`}>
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
}
