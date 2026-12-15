import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { filaments } from '../data/filaments';
import { matches, DEFAULT_FILTERS } from '../lib/filters';

interface Props {
  value: string;
  onChange: (q: string) => void;
  /** In the Explorer the query filters the list in place; elsewhere it shows a results list. */
  live: boolean;
  onOpen: (id: string) => void;
  onShowAll: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}

const MAX = 7;

export function SearchBox({ value, onChange, live, onOpen, onShowAll, inputRef }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const q = value.trim();
  const hits = useMemo(() => {
    if (!q) return [];
    const ql = q.toLowerCase();
    // Name hits first, then chemical name, then anything else the filter matches (uses, summary).
    const rank = (f: (typeof filaments)[number]) => {
      const n = f.name.toLowerCase(), c = f.code.toLowerCase(), ch = f.chemicalName.toLowerCase();
      const al = (f.aliases ?? []).map((a) => a.toLowerCase());
      return n.startsWith(ql) || al.includes(ql) ? 0 : n.includes(ql) || c.includes(ql) || al.some((a) => a.includes(ql)) ? 1 : ch.includes(ql) ? 2 : 3;
    };
    return filaments.filter((f) => matches(f, { ...DEFAULT_FILTERS, query: q }))
      .map((f, i) => ({ f, r: rank(f), i })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.f);
  }, [q]);
  const shown = hits.slice(0, MAX);
  const showList = !live && open && q.length > 0;
  // Last option is "Show all in Explorer".
  const count = shown.length + 1;

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    if (!showList) return;
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('pointerdown', down);
    return () => removeEventListener('pointerdown', down);
  }, [showList]);

  const choose = (i: number) => {
    setOpen(false);
    inputRef.current?.blur();
    if (i < shown.length) onOpen(shown[i].id);
    else onShowAll();
  };

  return (
    <div className="search-wrap" ref={wrap}>
      <label className="search">
        <Search size={15} aria-hidden />
        <input
          ref={inputRef} type="search" placeholder="Search materials or uses" aria-label="Search materials" value={value}
          role={live ? undefined : 'combobox'} aria-expanded={live ? undefined : showList} aria-controls={live ? undefined : listId}
          aria-activedescendant={showList ? `${listId}-${active}` : undefined} autoComplete="off"
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!showList) { if (e.key === 'Enter' && !live && q) { e.preventDefault(); setOpen(true); } return; }
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % count); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + count) % count); }
            else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
            else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
          }}
        />
        <kbd aria-hidden>/</kbd>
      </label>
      {showList && (
        <ul className="search-pop" id={listId} role="listbox" aria-label="Matching materials">
          {shown.length === 0 && <li className="search-empty" role="presentation">No material matches “{q}”.</li>}
          {shown.map((f, i) => (
            <li key={f.id} id={`${listId}-${i}`} role="option" aria-selected={i === active} data-family={f.family}
              onPointerEnter={() => setActive(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(i)}>
              <span className="fam-band" aria-hidden />
              <span className="search-name"><b>{f.name}</b><small>{f.chemicalName}</small></span>
            </li>
          ))}
          <li id={`${listId}-${shown.length}`} role="option" aria-selected={active === shown.length} className="search-all"
            onPointerEnter={() => setActive(shown.length)} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(shown.length)}>
            {hits.length ? `Show ${hits.length === 1 ? 'it' : `all ${hits.length}`} in Explorer` : 'Search in Explorer'}<ArrowRight size={14} aria-hidden />
          </li>
        </ul>
      )}
    </div>
  );
}
