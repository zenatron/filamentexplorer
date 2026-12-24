import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Check, Plus } from 'lucide-react';
import { Hazards } from './PrintIcons';
import { FAMILIES, type Filament } from '../data/types';
import { ENV, MECH, BUDGETS, STARTERS, sameNeeds, rank, type Needs, type EnvId, type MechId, type Budget } from '../lib/matcher';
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
  const key = JSON.stringify(needs);
  const [more, setMore] = useState({ key, n: 5 });
  const limit = more.key === key ? more.n : 5;
  const { top, fits, ruledOut, outOfReach } = rank(rows, needs, limit);
  // On phones the results start below the form, so the best match follows along until they are on screen.
  const results = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setPeek(!e.isIntersecting && e.boundingClientRect.top > 0), { rootMargin: '0px 0px -180px 0px' });
    if (results.current) io.observe(results.current);
    return () => io.disconnect();
  }, []);

  return (
    <section className="matcher">
      <div className="matcher-form">
        <h1>Find a material</h1>
        <p className="muted">Start from a part, or say what it has to survive.</p>
        <div className="starters" role="group" aria-label="Start from a part">
          {STARTERS.map((s) => <button key={s.label} className="tag" aria-pressed={sameNeeds(s.needs, needs)} onClick={() => setNeeds(s.needs)}>{s.label}</button>)}
        </div>
        <fieldset>
          <legend>Where it lives</legend>
          {(Object.keys(ENV) as EnvId[]).map((id) => <Choice key={id} on={needs.env.includes(id)} label={ENV[id].label} hint={ENV[id].hint} onClick={() => toggleEnv(id)} />)}
        </fieldset>
        <fieldset>
          <legend>What it has to be</legend>
          {(Object.keys(MECH) as MechId[]).map((id) => <Choice key={id} on={needs.mech.includes(id)} label={MECH[id].label} hint={MECH[id].hint} onClick={() => toggleMech(id)} />)}
        </fieldset>
        <fieldset>
          <legend>Budget</legend>
          {(Object.keys(BUDGETS) as Budget[]).map((id) => <Choice key={id} kind="radio" on={needs.budget === id} label={BUDGETS[id].label} hint={BUDGETS[id].hint} onClick={() => setNeeds({ ...needs, budget: id })} />)}
        </fieldset>
      </div>

      <div className="matcher-results" ref={results}>
        <p className="results-meta" aria-live="polite">
          <b>{fits}</b> {fits === 1 ? 'material fits' : 'materials fit'} your part and printer
          {ruledOut > 0 && <> · {ruledOut} ruled out</>}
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
        {fits > top.length && <button className="btn more-matches" onClick={() => setMore({ key, n: limit + 5 })}>Show {Math.min(5, fits - top.length)} more</button>}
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
      {peek && top[0] && (
        <button className="match-peek" data-family={top[0].f.family} onClick={() => results.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>
          <span className="fam-band" aria-hidden /><span><b>{top[0].f.name}</b><small>Best of {fits}</small></span><span className="score">{Math.round(top[0].score * 100)}<small>%</small></span><ArrowDown size={16} aria-hidden />
        </button>
      )}
    </section>
  );
}
