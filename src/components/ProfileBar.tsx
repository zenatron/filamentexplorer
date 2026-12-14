import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check, SlidersHorizontal } from 'lucide-react';
import { PRINTERS, DRYERS, printerById, printerName, fromPrinter, isStock, type PrinterProfile, type Printer } from '../lib/profile';
import type { Enclosure } from '../data/types';

interface Props { profile: PrinterProfile; onChange: (p: PrinterProfile) => void; printable: number; total: number }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function PrinterPicker({ profile, onPick, onCustom }: { profile: PrinterProfile; onPick: (p: Printer) => void; onCustom: () => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const cur = printerById[profile.printer];
  const stock = isStock(profile);
  const label = cur ? `${printerName(cur)}${stock ? '' : ' (modified)'}` : 'Custom printer';

  const results = useMemo(() => {
    const words = norm(q).split(' ').filter(Boolean);
    return PRINTERS.filter((p) => { const hay = norm(`${p.brand} ${p.model}`); return words.every((w) => hay.includes(w)); });
  }, [q]);
  // index 0 = Custom
  const items: ({ kind: 'custom' } | { kind: 'printer'; p: Printer })[] = [{ kind: 'custom' }, ...results.map((p) => ({ kind: 'printer' as const, p }))];

  useEffect(() => { if (open) { setQ(''); setActive(0); setTimeout(() => input.current?.focus(), 0); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('pointerdown', close);
    return () => removeEventListener('pointerdown', close);
  }, [open]);
  useEffect(() => { root.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const choose = (i: number) => {
    const it = items[i];
    if (!it) return;
    if (it.kind === 'custom') onCustom(); else onPick(it.p);
    setOpen(false);
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') setOpen(false);
  };

  let lastBrand = '';
  return (
    <div className="printer-pick" ref={root}>
      <button className="word" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && (
        <div className="printer-pop" role="dialog" aria-label="Choose your printer">
          <label className="picker-field">
            <Search size={16} aria-hidden />
            <input ref={input} value={q} placeholder="Search printers…" onChange={(e) => { setQ(e.target.value); setActive(results.length ? 1 : 0); }} onKeyDown={key}
              role="combobox" aria-expanded aria-controls="printer-list" spellCheck={false} autoComplete="off" />
          </label>
          <ul className="printer-list" id="printer-list" role="listbox">
            {items.map((it, i) => {
              if (it.kind === 'custom') return (
                <li key="custom" role="option" aria-selected={profile.printer === 'custom'} data-active={i === active || undefined}
                  onMouseMove={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); choose(i); }}>
                  <SlidersHorizontal size={15} aria-hidden />
                  <span className="pl-name"><b>Custom</b><small>Set every value yourself</small></span>
                  {profile.printer === 'custom' && <Check size={15} />}
                </li>
              );
              const p = it.p;
              const head = p.brand !== lastBrand ? (lastBrand = p.brand) : null;
              return [
                head && <li key={`h${p.brand}`} className="pl-brand" role="presentation">{p.brand}</li>,
                <li key={p.id} role="option" aria-selected={profile.printer === p.id} data-active={i === active || undefined}
                  onMouseMove={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); choose(i); }}>
                  <span className="pl-name">
                    <b>{p.model}</b>
                    <small>
                      {p.maxNozzle}°C nozzle · {p.maxBed}°C bed · {p.enclosure === 'active' ? `${p.chamberMax}°C chamber` : p.enclosure === 'passive' ? 'enclosed' : 'open'}
                      {p.hardened ? ' · hardened' : ''}
                    </small>
                  </span>
                  {profile.printer === p.id && <Check size={15} />}
                </li>,
              ];
            })}
            {results.length === 0 && <li className="pl-empty" role="presentation">No printer matches “{q}”. Pick Custom and set the limits yourself.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function Num({ value, onChange, min, max, step = 5, label, unit = '°C' }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; label: string; unit?: string }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const v = Math.round(Number(draft));
    if (Number.isFinite(v) && draft.trim() !== '') onChange(Math.min(max, Math.max(min, v)));
    else setDraft(String(value));
  };
  return (
    <span className="word num-field">
      <input type="number" inputMode="numeric" aria-label={label} value={draft} min={min} max={max} step={step}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      <span aria-hidden>{unit}</span>
    </span>
  );
}

/** The printer profile reads as a sentence; every underlined word is a control. */
export function ProfileBar({ profile: p, onChange, printable, total }: Props) {
  const set = (patch: Partial<PrinterProfile>) => onChange({ ...p, ...patch });
  const [open, setOpen] = useState(false);
  const cur = printerById[p.printer];
  const dryer = DRYERS.find((d) => d.max === p.dryerMax);
  return (
    <section className="profile" aria-label="My printer" data-open={open || undefined}>
      <button className="profile-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="lead">My printer</span>
        <span className="summary-text">{cur ? printerName(cur) : 'Custom'} · {p.maxNozzle} °C</span>
        <span className="tally"><b>{printable}</b>/{total}</span>
        <ChevronDown size={16} />
      </button>
      <div className="sentence">
        <span className="lead">My printer is</span>
        <PrinterPicker profile={p} onPick={(x) => onChange(fromPrinter(p, x))} onCustom={() => set({ printer: 'custom' })} />
        <span className="punct">. It reaches</span>
        <Num label="Maximum nozzle temperature" value={p.maxNozzle} min={150} max={500} onChange={(v) => set({ maxNozzle: v })} />
        <span>at the nozzle and</span>
        <Num label="Maximum bed temperature" value={p.maxBed} min={0} max={200} onChange={(v) => set({ maxBed: v })} />
        <span>at the bed, with</span>
        <select className="word" aria-label="Enclosure" value={p.enclosure}
          onChange={(e) => { const enclosure = e.target.value as Enclosure; set({ enclosure, chamberMax: enclosure === 'active' && !p.chamberMax ? 60 : p.chamberMax }); }}>
          <option value="open">no enclosure</option>
          <option value="passive">an enclosure</option>
          <option value="active">a heated chamber</option>
        </select>
        {p.enclosure === 'active' && (<>
          <span>up to</span>
          <Num label="Maximum chamber temperature" value={p.chamberMax} min={30} max={200} onChange={(v) => set({ chamberMax: v })} />
        </>)}
        <span className="punct">,</span>
        <button className="word toggle" aria-pressed={p.hardened} onClick={() => set({ hardened: !p.hardened })}>
          {p.hardened ? 'a hardened nozzle' : 'a brass nozzle'}
        </button>
        <span>and</span>
        <select className="word" aria-label="Filament dryer" value={dryer ? p.dryerMax : 'x'} onChange={(e) => set({ dryerMax: +e.target.value })}>
          {DRYERS.map((d) => <option key={d.max} value={d.max}>{d.label}</option>)}
          {!dryer && <option value="x" disabled>a {p.dryerMax} °C dryer</option>}
        </select>
        <span className="punct">.</span>
        {(() => {
          const parts: React.ReactNode[] = [];
          if (cur?.note) parts.push(cur.note);
          if (dryer?.examples) parts.push(`${dryer.max} °C covers ${dryer.examples}`);
          if (cur && !isStock(p)) parts.push(<>Edited from stock. <button className="linkish" onClick={() => onChange(fromPrinter(p, cur))}>Reset to {printerName(cur)}</button></>);
          if (cur?.source) parts.push(<a href={cur.source} target="_blank" rel="noreferrer">Spec source</a>);
          return parts.length ? <span className="sentence-note">{parts.map((x, i) => <span key={i}>{i ? ' · ' : ''}{x}</span>)}</span> : null;
        })()}

      </div>
      <div className="profile-result">
        <span className="tally"><b>{printable}</b> of {total} printable</span>
        <div className="seg" role="radiogroup" aria-label="Materials my printer can't print">
          {(['dim', 'hide'] as const).map((v) => (
            <button key={v} role="radio" aria-checked={p.overLimit === v} onClick={() => set({ overLimit: v })}>
              {v === 'dim' ? 'Show the rest' : 'Hide the rest'}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
