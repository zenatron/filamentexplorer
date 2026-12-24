import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, Check, Plus } from 'lucide-react';
import { FAMILIES, availabilityOf, type Family, type Filament } from '../data/types';
import { filaments } from '../data/filaments';
import { matchedVariant } from '../lib/filters';
import { fmt, metric } from '../lib/scales';
import { MAX_COMPARE } from '../lib/store';
import { BottomSheet } from './BottomSheet';

interface Props {
  picked: string[];
  /** Adds a material, or removes one that is already picked. */
  onToggle: (id: string) => void;
  blockedOf: (f: Filament) => string[];
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();

function score(f: Filament, q: string): number {
  if (!q) return 1;
  const name = norm(f.name), code = norm(f.code), chem = norm(f.chemicalName), fam = norm(FAMILIES[f.family].label);
  const uses = norm(f.bestUseCases.join(' '));
  const aliases = (f.aliases ?? []).map(norm);
  const sold = norm((f.variants ?? []).map((v) => `${v.name} ${v.maker ?? ''}`).join(' '));
  if (aliases.includes(q)) return 90;
  let s = 0;
  for (const w of q.split(' ')) {
    if (name === w) s += 100;
    else if (name.startsWith(w)) s += 60;
    else if (name.split(' ').some((p) => p.startsWith(w))) s += 40;
    else if (name.includes(w) || code.includes(w) || aliases.some((a) => a.includes(w))) s += 25;
    else if (sold.includes(w)) s += 18;
    else if (chem.includes(w) || fam.includes(w)) s += 12;
    else if (uses.includes(w)) s += 5;
    else return 0;
  }
  return s;
}

/** Before you type: the everyday ones, then what you can buy anywhere, easiest to print first. */
const STAPLES = ['PLA', 'PETG', 'ABS', 'ASA', 'TPU 95A', 'PC', 'PLA-CF', 'PETG-CF', 'PA6-CF'];
const staple = (f: Filament) => { const i = STAPLES.indexOf(f.name); return i < 0 ? STAPLES.length : i; };
const byDefault = (a: Filament, z: Filament) =>
  staple(a) - staple(z) || +(a.family === 'support') - +(z.family === 'support') || +(availabilityOf(a) !== 'common') - +(availabilityOf(z) !== 'common') || a.ratings.difficulty - z.ratings.difficulty || a.name.localeCompare(z.name);

function search(q: string, family: Family | null) {
  const nq = norm(q);
  return filaments
    .filter((f) => !family || f.family === family)
    .map((f) => ({ f, s: score(f, nq) }))
    .filter((x) => x.s > 0)
    .sort((a, z) => z.s - a.s || byDefault(a.f, z.f))
    .map((x) => x.f);
}

const STATS = ['strength', 'heat', 'cost'].map(metric);

function Option({ f, q, picked, blocked }: { f: Filament; q: string; picked: boolean; blocked: boolean }) {
  const hit = matchedVariant(f, q);
  const stats = STATS.map((a) => { const r = a.get(f); return r && (a.key === 'cost' ? `$${fmt(a, r[1])}/kg` : `${fmt(a, r[1])} ${a.unit}`); }).filter(Boolean).join(' · ');
  return (
    <>
      <span className="fam-band" aria-hidden />
      <span className="picker-name">
        <b>{f.name}</b>
        <small>{hit ? `Sold as ${hit.name}` : f.chemicalName}</small>
        <small className="picker-stats">{stats || 'No published figures'}{blocked && <span className="blocked-reason"> · out of reach</span>}</small>
      </span>
      <span className="picker-mark" data-on={picked || undefined} aria-hidden>{picked ? <Check size={14} strokeWidth={2.5} /> : <Plus size={14} />}</span>
    </>
  );
}

/** Search-as-you-type list under a field. Stays open, so you can add several in a row. */
export function MaterialPicker({ picked, onToggle, blockedOf }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const results = useMemo(() => search(q, null).slice(0, 40), [q]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => { list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const pick = (f: Filament) => { onToggle(f.id); setQ(''); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); const f = results[active]; if (f) pick(f); }
    else if (e.key === 'Escape') { setOpen(false); input.current?.blur(); }
  };

  return (
    <div className="picker" data-open={open || undefined}>
      <label className="picker-field">
        <Search size={16} aria-hidden />
        <input
          ref={input} value={q} placeholder={picked.length ? 'Add another material…' : 'Search materials to compare…'} spellCheck={false} autoComplete="off"
          role="combobox" aria-expanded={open} aria-controls={id} aria-activedescendant={open && results[active] ? `${id}-${results[active].id}` : undefined}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={key}
        />
      </label>
      {open && (
        <ul className="picker-list" role="listbox" id={id} ref={list}>
          {results.length === 0 && <li className="picker-empty">No material matches “{q}”.</li>}
          {results.map((f, i) => (
            <li key={f.id} id={`${id}-${f.id}`} role="option" aria-selected={picked.includes(f.id)} data-active={i === active || undefined} data-family={f.family}
              onMouseDown={(e) => { e.preventDefault(); pick(f); }} onMouseMove={() => setActive(i)}>
              <Option f={f} q={q} picked={picked.includes(f.id)} blocked={blockedOf(f).length > 0} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The same picker for phones: a full panel with families to narrow by, open until you're done. */
export function MaterialSheet({ picked, onToggle, blockedOf, onClose }: Props & { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [family, setFamily] = useState<Family | null>(null);
  const results = useMemo(() => search(q, family), [q, family]);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { list.current?.scrollTo(0, 0); }, [q, family]);
  const full = picked.length >= MAX_COMPARE;
  return (
    <BottomSheet title="Add materials" onClose={onClose}
      foot={<button className="btn primary" onClick={onClose}>{picked.length === 0 ? 'Done' : `Done · ${picked.length} of ${MAX_COMPARE}`}</button>}>
      <div className="pick-head">
        <label className="picker-field"><Search size={16} aria-hidden /><input value={q} placeholder="Name, brand or use…" aria-label="Search materials" onChange={(e) => setQ(e.target.value)} spellCheck={false} autoComplete="off" /></label>
        <div className="pick-chips" role="group" aria-label="Family">
          {(Object.keys(FAMILIES) as Family[]).map((x) => (
            <button key={x} className="lchip" data-family={x} aria-pressed={family === x} onClick={() => setFamily(family === x ? null : x)}><span className="fam-band" aria-hidden />{FAMILIES[x].label}</button>
          ))}
        </div>
      </div>
      <ul className="picker-list pick-list" ref={list}>
        {results.length === 0 && <li className="picker-empty">No material matches “{q}”{family ? ` in ${FAMILIES[family].label}` : ''}.</li>}
        {results.map((f) => {
          const on = picked.includes(f.id);
          return (
            <li key={f.id} data-family={f.family}>
              <button className="pick-row" aria-pressed={on} disabled={full && !on} onClick={() => onToggle(f.id)}>
                <Option f={f} q={q} picked={on} blocked={blockedOf(f).length > 0} />
              </button>
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}
