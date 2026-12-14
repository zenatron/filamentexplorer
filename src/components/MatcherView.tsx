import { Check, Plus } from 'lucide-react';
import { Hazards } from './PrintIcons';
import { FAMILIES, type Filament } from '../data/types';
import { ENV, MECH, BUDGETS, rank, type Needs, type EnvId, type MechId, type Budget } from '../lib/matcher';
import { usePersistent } from '../lib/store';
import { DEFAULT_NEEDS } from '../lib/matcher';

interface Props { rows: { f: Filament; blocked: string[] }[]; compare: string[]; onCompare: (id: string) => void; onOpen: (id: string) => void }

function Choice({ on, label, hint, onClick, kind = 'checkbox' }: { on: boolean; label: string; hint: string; onClick: () => void; kind?: 'checkbox' | 'radio' }) {
  return (
    <button className="choice" role={kind} aria-checked={on} onClick={onClick}>
      <span className="choice-mark" data-kind={kind}>{on && <Check size={12} strokeWidth={3} />}</span>
      <span className="choice-text"><b>{label}</b><small>{hint}</small></span>
    </button>
  );
}

export function MatcherView({ rows, compare, onCompare, onOpen }: Props) {
  const [needs, setNeeds] = usePersistent<Needs>('fx.needs', DEFAULT_NEEDS);
  const toggleEnv = (id: EnvId) => {
    if (id === 'indoor') return setNeeds({ ...needs, env: ['indoor'] });
    const cur = needs.env.filter((e) => e !== 'indoor');
    const next = cur.includes(id) ? cur.filter((e) => e !== id) : [...cur, id];
    setNeeds({ ...needs, env: next.length ? next : ['indoor'] });
  };
  const toggleMech = (id: MechId) => {
    let next = needs.mech.includes(id) ? needs.mech.filter((m) => m !== id) : [...needs.mech, id];
    if (id === 'flexible' && next.includes('flexible')) next = next.filter((m) => m !== 'rigid');
    if (id === 'rigid' && next.includes('rigid')) next = next.filter((m) => m !== 'flexible');
    setNeeds({ ...needs, mech: next });
  };
  const { top, ruledOut, outOfReach } = rank(rows, needs);
  const blockedCount = rows.filter((r) => r.blocked.length).length;

  return (
    <section className="matcher">
      <div className="matcher-form">
        <h1>Find a material</h1>
        <p className="muted">Describe the part. Results update as you go and respect your printer above.</p>
        <fieldset>
          <legend>Environment</legend>
          {(Object.keys(ENV) as EnvId[]).map((id) => <Choice key={id} on={needs.env.includes(id)} label={ENV[id].label} hint={ENV[id].hint} onClick={() => toggleEnv(id)} />)}
        </fieldset>
        <fieldset>
          <legend>Capabilities</legend>
          {(Object.keys(MECH) as MechId[]).map((id) => <Choice key={id} on={needs.mech.includes(id)} label={MECH[id].label} hint={MECH[id].hint} onClick={() => toggleMech(id)} />)}
        </fieldset>
        <fieldset>
          <legend>Budget</legend>
          {(Object.keys(BUDGETS) as Budget[]).map((id) => <Choice key={id} kind="radio" on={needs.budget === id} label={BUDGETS[id].label} hint={BUDGETS[id].hint} onClick={() => setNeeds({ ...needs, budget: id })} />)}
        </fieldset>
      </div>

      <div className="matcher-results" aria-live="polite">
        <p className="results-meta">
          Top {top.length} of {rows.length}
          {ruledOut > 0 && <> · {ruledOut} fail a requirement</>}
          {blockedCount > 0 && <> · {blockedCount} out of reach for your printer</>}
        </p>
        {top.length === 0 && <div className="view-empty"><p>Nothing your printer can make meets every requirement. Drop one, or widen the printer profile.</p></div>}
        <ol className="matches">
          {top.map((m, i) => (
            <li key={m.f.id} className="match" data-family={m.f.family}>
              <div className="match-head">
                <span className="rank">{i + 1}</span>
                <span className="fam-band" aria-hidden />
                <button className="match-name" onClick={() => onOpen(m.f.id)}><b>{m.f.name}</b><small>{m.f.chemicalName}</small></button>
                <span className="score" aria-label={`${Math.round(m.score * 100)} percent match`}>{Math.round(m.score * 100)}<small>%</small></span>
                <button className="add" aria-pressed={compare.includes(m.f.id)} onClick={() => onCompare(m.f.id)} aria-label={`Compare ${m.f.name}`}>
                  {compare.includes(m.f.id) ? <Check size={14} strokeWidth={2.5} /> : <Plus size={14} />}
                </button>
              </div>
              <p className="why">{m.why}</p>
              <div className="parts">
                {m.parts.map((p) => (
                  <div className="part" key={p.label} title={`Weight ${p.weight}`}>
                    <span>{p.label}{p.weight < 1 && <small> ×{p.weight}</small>}</span>
                    <span className="part-bar"><i style={{ width: `${Math.round(p.score * 100)}%` }} /></span>
                    <span className="part-val">{Math.round(p.score * 100)}</span>
                  </div>
                ))}
              </div>
              <div className="match-chips">
                <Hazards f={m.f} words />
                {m.watch.length > 0 && <ul className="match-notes">{m.watch.map((w) => <li key={w}>{w}</li>)}</ul>}
              </div>
            </li>
          ))}
        </ol>
        {outOfReach.length > 0 && (
          <div className="near">
            <h2>Would rank higher with a bigger printer</h2>
            {outOfReach.map((m) => (
              <button key={m.f.id} className="near-item" data-family={m.f.family} onClick={() => onOpen(m.f.id)}>
                <span className="fam-band" aria-hidden /><b>{m.f.name}</b> {Math.round(m.score * 100)}% <span className="blocked-reason">{m.blocked.join(' · ')}</span>
              </button>
            ))}
          </div>
        )}
        <p className="muted small">
          Match % is a weighted average of each need’s score (0–100). Every need you pick weighs 1, price and ease of printing weigh less, as shown. Materials that fail a hard requirement are left out. UV, chemical and creep scores use editorial ratings.
        </p>
      </div>
    </section>
  );
}
