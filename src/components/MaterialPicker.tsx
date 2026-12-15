import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, Check } from 'lucide-react';
import { FAMILIES, type Filament } from '../data/types';
import { filaments } from '../data/filaments';

interface Props {
  exclude: string[];
  onPick: (id: string) => void;
  blockedOf?: (f: Filament) => string[];
  placeholder?: string;
  autoFocus?: boolean;
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();

function score(f: Filament, q: string): number {
  if (!q) return 1;
  const name = norm(f.name), code = norm(f.code), chem = norm(f.chemicalName), fam = norm(FAMILIES[f.family].label);
  const uses = norm(f.bestUseCases.join(' '));
  const aliases = (f.aliases ?? []).map(norm);
  const qa = norm(q);
  if (aliases.includes(qa)) return 90;
  let s = 0;
  for (const w of q.split(' ')) {
    if (name === w) s += 100;
    else if (name.startsWith(w)) s += 60;
    else if (name.split(' ').some((p) => p.startsWith(w))) s += 40;
    else if (name.includes(w) || code.includes(w) || aliases.some((a) => a.includes(w))) s += 25;
    else if (chem.includes(w) || fam.includes(w)) s += 12;
    else if (uses.includes(w)) s += 5;
    else return 0;
  }
  return s;
}

/** Search-as-you-type combobox for adding a material. */
export function MaterialPicker({ exclude, onPick, blockedOf, placeholder = 'Add a material…', autoFocus }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  const results = useMemo(() => {
    const nq = norm(q);
    return filaments
      .map((f) => ({ f, s: score(f, nq) }))
      .filter((x) => x.s > 0)
      .sort((a, z) => z.s - a.s || a.f.name.localeCompare(z.f.name))
      .slice(0, nq ? 12 : 60)
      .map((x) => x.f);
  }, [q]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (f: Filament) => {
    if (exclude.includes(f.id)) return;
    onPick(f.id);
    setQ('');
    setOpen(false);
    input.current?.blur();
  };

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
          ref={input} value={q} autoFocus={autoFocus} placeholder={placeholder} spellCheck={false} autoComplete="off"
          role="combobox" aria-expanded={open} aria-controls={id} aria-activedescendant={open && results[active] ? `${id}-${results[active].id}` : undefined}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={key}
        />
      </label>
      {open && (
        <ul className="picker-list" role="listbox" id={id} ref={list}>
          {results.length === 0 && <li className="picker-empty">No material matches “{q}”.</li>}
          {results.map((f, i) => {
            const taken = exclude.includes(f.id);
            const blocked = blockedOf?.(f) ?? [];
            return (
              <li key={f.id} id={`${id}-${f.id}`} role="option" aria-selected={i === active} aria-disabled={taken || undefined}
                data-active={i === active || undefined} data-family={f.family}
                onMouseDown={(e) => { e.preventDefault(); pick(f); }} onMouseMove={() => setActive(i)}>
                <span className="fam-band" aria-hidden />
                <span className="picker-name"><b>{f.name}</b><small>{f.chemicalName}</small></span>
                {taken ? <span className="picker-meta"><Check size={14} /> Added</span>
                  : blocked.length ? <span className="picker-meta blocked-reason">{blocked[0]}</span> : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
