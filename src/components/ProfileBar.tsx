import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check, SlidersHorizontal } from 'lucide-react';
import { useMedia } from '../lib/hooks';
import { BottomSheet } from './BottomSheet';
import { Select } from './Select';
import { specLine, PRINTERS, DRYERS, printerById, printerName, fromPrinter, isStock, type PrinterProfile, type Printer } from '../lib/profile';
import type { Enclosure } from '../data/types';

interface Props { profile: PrinterProfile; onChange: (p: PrinterProfile) => void; printable: number; total: number }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const BRANDS = [...new Set(PRINTERS.map((p) => p.brand))].sort((a, b) => +(a === 'Generic') - +(b === 'Generic'));

function PrinterPicker({ profile, phone, onPick, onCustom }: { profile: PrinterProfile; phone: boolean; onPick: (p: Printer) => void; onCustom: () => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [brand, setBrand] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const cur = printerById[profile.printer];
  const label = cur ? `${printerName(cur)}${isStock(profile) ? '' : ' (edited)'}` : 'Custom printer';

  const results = useMemo(() => {
    const words = norm(q).split(' ').filter(Boolean);
    const hay = (p: Printer) => norm(`${p.brand} ${p.model}`);
    // "k3" should land on the K3 before the MK3S+: whole words, then word starts, then anything.
    const rank = (p: Printer) => Math.max(0, ...words.map((w) => { const parts = hay(p).split(' '); return parts.includes(w) ? 0 : parts.some((x) => x.startsWith(w)) ? 1 : 2; }));
    return PRINTERS.filter((p) => (!brand || p.brand === brand) && words.every((w) => hay(p).includes(w) || hay(p).replace(/ /g, '').includes(w)))
      .sort((a, b) => rank(a) - rank(b));
  }, [q, brand]);
  // index 0 = Custom
  const items: ({ kind: 'custom' } | { kind: 'printer'; p: Printer })[] = [{ kind: 'custom' }, ...results.map((p) => ({ kind: 'printer' as const, p }))];

  // Opens on the printer you have.
  useEffect(() => {
    if (!open) return;
    setQ(''); setBrand(null);
    setActive(Math.max(0, PRINTERS.findIndex((p) => p.id === profile.printer) + 1));
    // Focusing on a phone would cover the list with the keyboard.
    if (!phone) setTimeout(() => input.current?.focus(), 0);
  }, [open]);
  useEffect(() => {
    if (!open || phone) return;
    const close = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener('pointerdown', close);
    return () => removeEventListener('pointerdown', close);
  }, [open, phone]);
  useEffect(() => { list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [active, open]);
  useEffect(() => { if (q || brand) list.current?.scrollTo(0, 0); }, [q, brand]);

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

  const field = (
    <label className="picker-field">
      <Search size={16} aria-hidden />
      <input ref={input} value={q} placeholder="Search printers…" onChange={(e) => { setQ(e.target.value); setActive(1); }} onKeyDown={key}
        role="combobox" aria-expanded aria-controls="printer-list" aria-label="Search printers" spellCheck={false} autoComplete="off" />
    </label>
  );
  let lastBrand = '';
  const options = (
    <ul className="printer-list" id="printer-list" role="listbox" aria-label="Printers" ref={list}>
      {items.map((it, i) => {
        const p = it.kind === 'printer' ? it.p : null;
        const on = profile.printer === (p?.id ?? 'custom');
        const head = p && p.brand !== lastBrand ? (lastBrand = p.brand) : null;
        return [
          head && <li key={`h${i}`} className="pl-brand" role="presentation">{head}</li>,
          <li key={p?.id ?? 'custom'} role="option" aria-selected={on} data-active={i === active || undefined}
            onMouseMove={() => setActive(i)} onClick={() => choose(i)}>
            {!p && <SlidersHorizontal size={15} aria-hidden />}
            <span className="pl-name"><b>{p ? p.model : 'Custom'}</b><small>{p ? specLine(p) : 'Set every value yourself'}</small></span>
            {on && <Check size={15} />}
          </li>,
        ];
      })}
      {results.length === 0 && <li className="pl-empty" role="presentation">No printer matches “{q}”. Pick Custom and set the limits yourself.</li>}
    </ul>
  );
  if (phone) return (
    <>
      <button className="pb-printer" aria-haspopup="dialog" onClick={() => setOpen(true)}><b>{label}</b><span>Change</span></button>
      {open && (
        <BottomSheet title="Your printer" onClose={() => setOpen(false)}>
          <div className="pick-head">
            {field}
            <div className="pick-chips" role="group" aria-label="Brand">
              {BRANDS.map((b) => <button key={b} className="tag" aria-pressed={brand === b} onClick={() => setBrand(brand === b ? null : b)}>{b}</button>)}
            </div>
          </div>
          {options}
        </BottomSheet>
      )}
    </>
  );
  return (
    <div className="printer-pick" ref={root}>
      <button className="word" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && <div className="printer-pop" role="dialog" aria-label="Choose your printer">{field}{options}</div>}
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
export function ProfileBar(props: Props) {
  return useMedia('(max-width: 760px)') ? <PhoneBar {...props} /> : <SentenceBar {...props} />;
}

function SentenceBar({ profile: p, onChange, printable, total }: Props) {
  const set = (patch: Partial<PrinterProfile>) => onChange({ ...p, ...patch });
  const cur = printerById[p.printer];
  const dryer = DRYERS.find((d) => d.max === p.dryerMax);
  return (
    <section className="profile" aria-label="My printer">
      <div className="sentence">
        <span className="lead">My printer is</span>
        <PrinterPicker phone={false} profile={p} onPick={(x) => onChange(fromPrinter(p, x))} onCustom={() => set({ printer: 'custom' })} />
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
          {p.hardened ? 'a hardened nozzle' : 'a standard nozzle'}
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
        <span className="tally">Prints <b>{printable}</b> of {total}</span>
        <div className="seg" role="radiogroup" aria-label="Materials my printer can't print">
          {(['dim', 'hide'] as const).map((v) => (
            <button key={v} role="radio" aria-checked={p.overLimit === v} onClick={() => set({ overLimit: v })}>
              {v === 'dim' ? 'Show all' : 'Printable only'}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** On phones: pick the printer and you're done. Its limits are one line, and only open up when you want to change them. */
function PhoneBar({ profile: p, onChange, printable, total }: Props) {
  const set = (patch: Partial<PrinterProfile>) => onChange({ ...p, ...patch });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const cur = printerById[p.printer];
  const dryer = DRYERS.find((d) => d.max === p.dryerMax);
  const editing = edit || !cur;
  return (
    <section className="profile" aria-label="My printer" data-open={open || undefined}>
      <button className="profile-summary" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="lead">My printer</span>
        <span className="summary-text">{cur ? printerName(cur) : 'Custom'}</span>
        <span className="tally">Prints <b>{printable}</b> of {total}</span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {open && (
        <div className="pb">
          <PrinterPicker phone profile={p} onPick={(x) => { onChange(fromPrinter(p, x)); setEdit(false); }} onCustom={() => set({ printer: 'custom' })} />
          {!editing ? (
            <button className="pb-specs" onClick={() => setEdit(true)}><span>{specLine(p)}</span><u>Edit</u></button>
          ) : (
            <div className="pb-grid">
              <div className="pb-f"><span>Nozzle, max</span><Num label="Maximum nozzle temperature" value={p.maxNozzle} min={150} max={500} onChange={(v) => set({ maxNozzle: v })} /></div>
              <div className="pb-f"><span>Bed, max</span><Num label="Maximum bed temperature" value={p.maxBed} min={0} max={200} onChange={(v) => set({ maxBed: v })} /></div>
              <label className="pb-f"><span>Nozzle type</span>
                <Select value={p.hardened ? 'h' : 'b'} onChange={(e) => set({ hardened: e.target.value === 'h' })}><option value="b">Standard</option><option value="h">Hardened</option></Select></label>
              <label className="pb-f"><span>Enclosure</span>
                <Select value={p.enclosure} onChange={(e) => { const enclosure = e.target.value as Enclosure; set({ enclosure, chamberMax: enclosure === 'active' && !p.chamberMax ? 60 : p.chamberMax }); }}>
                  <option value="open">None</option><option value="passive">Enclosed</option><option value="active">Heated</option></Select></label>
              {p.enclosure === 'active' && <div className="pb-f"><span>Chamber, max</span><Num label="Maximum chamber temperature" value={p.chamberMax} min={30} max={200} onChange={(v) => set({ chamberMax: v })} /></div>}
              {cur && <div className="pb-done">{!isStock(p) && <button className="linkish" onClick={() => onChange(fromPrinter(p, cur))}>Reset</button>}<button className="linkish" onClick={() => setEdit(false)}>Done</button></div>}
            </div>
          )}
          <div className="pb-row">
            <label className="pb-dryer"><span>Dryer</span>
              <Select value={dryer ? p.dryerMax : 'x'} onChange={(e) => set({ dryerMax: +e.target.value })}>
                {DRYERS.map((d) => <option key={d.max} value={d.max}>{d.max ? `${d.max} °C` : 'None'}</option>)}
                {!dryer && <option value="x" disabled>{p.dryerMax} °C</option>}
              </Select></label>
            <button className="pb-switch" role="switch" aria-checked={p.overLimit === 'hide'} onClick={() => set({ overLimit: p.overLimit === 'hide' ? 'dim' : 'hide' })}><span>Printable only</span><i aria-hidden /></button>
          </div>
          {(cur?.note || cur?.source) && <p className="sentence-note">{cur.note}{cur.note && cur.source ? ' · ' : ''}{cur.source && <a href={cur.source} target="_blank" rel="noreferrer">Spec source</a>}</p>}
        </div>
      )}
    </section>
  );
}
