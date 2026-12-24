import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, ArrowDown, ArrowLeftRight } from 'lucide-react';
import { HELP, BETTER_LABEL, LEGEND, LEGEND_SHORT } from '../lib/help';
import { PRINT_ICONS, PrintGlyph } from './PrintIcons';
import { Rich } from './Rich';

/** Drawn, not typed: a "?" from the font sits above the middle of its line. */
const QuestionMark = () => (
  <svg viewBox="0 0 16 16" aria-hidden><path d="M5.75 6.1a2.25 2.25 0 1 1 3.4 1.95C8.4 8.5 8 8.9 8 9.65" /><circle cx="8" cy="12" r="1" /></svg>
);

/** Small (?) next to a property label. Hover or focus on desktop, tap on touch. */
export function InfoTip({ k, label, wide }: { k: string; label?: string; wide?: boolean }) {
  const h = k === 'legend' ? { title: 'Properties', text: '', better: 'neither' as const } : k === 'printing' ? { title: 'Printing', text: '', better: 'neither' as const } : HELP[k];
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const w = Math.min(wide ? 380 : 300, innerWidth - 16);
    const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8));
    const ph = pop.current?.offsetHeight ?? 160;
    const above = r.bottom + ph + 12 > innerHeight && r.top - ph - 12 > 0;
    setPos({ left, top: above ? r.top - ph - 8 : r.bottom + 8, above });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return;
      // Long legends scroll inside the popover; only page scrolls close it.
      if (e.type === 'scroll' && pop.current?.contains(e.target as Node)) return;
      setOpen(false); setPinned(false);
    };
    const outside = (e: PointerEvent) => { if (!btn.current?.contains(e.target as Node) && !pop.current?.contains(e.target as Node)) { setOpen(false); setPinned(false); } };
    addEventListener('scroll', close, true);
    addEventListener('keydown', close);
    addEventListener('pointerdown', outside);
    return () => { removeEventListener('scroll', close, true); removeEventListener('keydown', close); removeEventListener('pointerdown', outside); };
  }, [open]);
  if (!h) return null;

  const Icon = h.better === 'high' ? ArrowUp : h.better === 'low' ? ArrowDown : ArrowLeftRight;
  return (
    <>
      <button ref={btn} type="button" className="info" aria-label={`About ${(label ?? h.title).replace(/\bTg\b/, 'glass transition temperature')}`} aria-describedby={open ? id : undefined} aria-expanded={open}
        onClick={(e) => { e.stopPropagation(); setPinned(!pinned); setOpen(!pinned); }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && !pinned && setOpen(false)}
        onFocus={() => setOpen(true)} onBlur={() => !pinned && setOpen(false)}>
        <QuestionMark />
      </button>
      {open && createPortal(
        <div ref={pop} id={id} role="tooltip" className="info-pop" data-wide={wide || undefined} style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}>
          <b><Rich>{h.title}</Rich></b>
          {k === 'printing' ? (
            <div className="pi-legend">
              <p className="pi-row"><span className="pi-sample">240–260°</span><span>Nozzle temperature range. Amber when your printer can’t reach it.</span></p>
              <p className="pi-row"><span className="pips pi-sample" aria-hidden>{Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < 6 || undefined} />)}</span><span>Print difficulty, 1–10. Fewer bars is easier.</span></p>
              <ul>
                {PRINT_ICONS.filter((i) => !i.optional).map((i) => (
                  <li key={i.id} className="hz" data-pi={i.id}><PrintGlyph icon={i} size={15} /><span><b>{i.word}</b>{i.legend}</span></li>
                ))}
              </ul>
            </div>
          ) : k === 'legend' ? (
            <dl className="legend-list">
              {LEGEND.map((g) => (
                <div key={g.group}>
                  <dt>{g.group}</dt>
                  {g.keys.map((x) => {
                    const b = HELP[x].better;
                    const I = b === 'high' ? ArrowUp : b === 'low' ? ArrowDown : ArrowLeftRight;
                    return <dd key={x}><span><Rich>{HELP[x].title}</Rich></span><small><Rich>{LEGEND_SHORT[x]}</Rich></small><I size={12} aria-label={BETTER_LABEL[b]} /></dd>;
                  })}
                </div>
              ))}
              <p className="better-note"><ArrowUp size={11} /> higher is better · <ArrowDown size={11} /> lower is better · <ArrowLeftRight size={11} /> trade-off</p>
            </dl>
          ) : (<>
            <p><Rich>{h.text}</Rich></p>
            <span className="better" data-better={h.better}><Icon size={13} aria-hidden />{BETTER_LABEL[h.better]}</span>
            {h.betterNote && <p className="better-note">{h.betterNote}</p>}
          </>)}
        </div>,
        document.body,
      )}
    </>
  );
}
