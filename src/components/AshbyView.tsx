import { Select } from './Select';
import { InfoTip } from './InfoTip';
import { useEffect, useMemo, useRef, useState } from 'react';
import { scaleLinear, scaleLog, scaleSqrt } from 'd3-scale';
import { polygonHull } from 'd3-polygon';
import { line, curveCatmullRomClosed } from 'd3-shape';
import { ArrowLeftRight, Check, ChevronDown, Plus, FileText, X as Close, ZoomOut } from 'lucide-react';
import { FAMILIES, type Family, type Filament } from '../data/types';
import { METRICS, metric, fmt, type Axis } from '../lib/scales';
import { usePersistent } from '../lib/store';
import { useMedia } from '../lib/hooks';

interface Props {
  rows: { f: Filament; blocked: string[] }[];
  focusId: string | null;
  onOpen: (id: string) => void;
  onCompare: (id: string) => void;
  compare: string[];
}

const PRESETS: { label: string; x: string; y: string }[] = [
  { label: 'Strength vs ease', x: 'difficulty', y: 'strength' },
  { label: 'Heat vs cost', x: 'cost', y: 'heat' },
  { label: 'Stiffness vs toughness', x: 'toughness', y: 'stiffness' },
  { label: 'Strength vs weight', x: 'density', y: 'strength' },
];

interface Prefs { x: string; y: string; logX: boolean | null; logY: boolean | null; mode: 'dots' | 'ranges'; size: string; outlines: boolean; fams: Family[] }
/** `fams` empty means every family but sintered metal, whose values would squash everything else into a corner. */
const DEFAULT: Prefs = { x: 'difficulty', y: 'strength', logX: null, logY: null, mode: 'dots', size: 'none', outlines: false, fams: [] };

function niceTicks(lo: number, hi: number, log: boolean, n: number): number[] {
  if (!log || Math.log10(hi / lo) < 1.1) return scaleLinear().domain([lo, hi]).ticks(n);
  const out: number[] = [];
  const steps = Math.log10(hi / lo) > 2.2 ? [1, 3] : [1, 2, 5];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++)
    for (const s of steps) { const v = s * 10 ** e; if (v >= lo && v <= hi) out.push(v); }
  return out;
}
const tickFmt = (v: number) => (v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : v < 1 ? String(+v.toFixed(2)) : String(+v.toFixed(1)));
const rangeText = (a: Axis, f: Filament) => {
  const r = a.get(f)!;
  return r[0] === r[2] ? `${fmt(a, r[1])} ${a.unit}` : `${fmt(a, r[1])} ${a.unit} (${fmt(a, r[0])}–${fmt(a, r[2])})`;
};

export function AshbyView({ rows, focusId, onOpen, onCompare, compare }: Props) {
  const [p, setP] = usePersistent<Prefs>('fx.ashby3', DEFAULT);
  const set = (patch: Partial<Prefs>) => setP({ ...p, ...patch });
  const shown = (fam: Family) => (p.fams.length ? p.fams.includes(fam) : fam !== 'metal');
  const [hover, setHover] = useState<string | null>(null);
  const [hoverFam, setHoverFam] = useState<Family | null>(null);
  const [selected, setSelected] = useState<string | null>(focusId);
  const [zoom, setZoom] = useState<{ x: [number, number]; y: [number, number] } | null>(null);
  const [brush, setBrushState] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const brushRef = useRef<typeof brush>(null);
  const setBrush = (b: typeof brush) => { brushRef.current = b; setBrushState(b); };
  const wrap = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [w, setW] = useState(900);
  const touch = useMedia('(pointer: coarse)');
  const [opts, setOpts] = useState(false);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.floor(e.contentRect.width))));
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setZoom(null), [p.x, p.y, p.logX, p.logY, p.fams.join(), p.mode]);

  const X = metric(p.x), Y = metric(p.y);
  const isLogX = p.logX ?? !!X.log, isLogY = p.logY ?? !!Y.log;
  const narrow = w < 640;
  const h = Math.round(Math.min(720, Math.max(360, w * (narrow ? 1 : 0.56))));
  const m = { t: 18, r: narrow ? 12 : 24, b: 42, l: narrow ? 42 : 56 };

  const withData = useMemo(() => rows.filter(({ f }) => X.get(f) && Y.get(f)), [rows, p.x, p.y]);
  const famCounts = useMemo(() => {
    const c = new Map<Family, number>();
    for (const { f } of withData) c.set(f.family, (c.get(f.family) ?? 0) + 1);
    return c;
  }, [withData]);
  const pts = withData.filter(({ f }) => shown(f.family));
  const excluded = rows.length - withData.length;

  const ext = (A: Axis, log: boolean): [number, number] => {
    if (!pts.length) return log ? [1, 10] : [0, 10];
    const vals = pts.flatMap(({ f }) => { const r = A.get(f)!; return [r[0], r[2]]; });
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (log) { lo = Math.max(lo / 1.25, 0.005); hi = hi * 1.25; }
    else { const pad = (hi - lo) * 0.07 || 1; lo = lo - pad < 0 && lo >= 0 ? 0 : lo - pad; hi += pad; }
    return [lo, hi];
  };
  const fullX = ext(X, isLogX), fullY = ext(Y, isLogY);
  const [x0, x1] = zoom?.x ?? fullX;
  const [y0, y1] = zoom?.y ?? fullY;
  const sx = (isLogX ? scaleLog() : scaleLinear()).domain([x0, x1]).range([m.l, w - m.r]);
  const sy = (isLogY ? scaleLog() : scaleLinear()).domain([y0, y1]).range([h - m.b, m.t]);
  const sizeMetric = p.size !== 'none' && p.mode === 'dots' ? metric(p.size) : null;
  const sizeVals = sizeMetric ? pts.map(({ f }) => sizeMetric.get(f)?.[1] ?? 0) : [0, 1];
  const sr = scaleSqrt().domain([Math.min(...sizeVals), Math.max(...sizeVals)]).range([3.5, 15]);

  const within = (v: number, lo: number, hi: number) => v >= Math.min(lo, hi) && v <= Math.max(lo, hi);
  const shapes = pts.map(({ f, blocked }) => {
    const rx = X.get(f)!, ry = Y.get(f)!;
    const cx = sx(rx[1]), cy = sy(ry[1]);
    const left = sx(rx[0]), right = sx(rx[2]), top = sy(ry[2]), bottom = sy(ry[0]);
    const r = sizeMetric ? sr(sizeMetric.get(f)?.[1] ?? 0) : 4.5;
    const ranges = p.mode === 'ranges';
    const ex = ranges ? Math.max(4, (right - left) / 2) : r, ey = ranges ? Math.max(4, (bottom - top) / 2) : r;
    const ecx = ranges ? (left + right) / 2 : cx, ecy = ranges ? (top + bottom) / 2 : cy;
    const visible = within(rx[1], x0, x1) && within(ry[1], y0, y1);
    return { f, blocked, cx, cy, ecx, ecy, ex, ey, left, right, top, bottom, visible };
  });
  type Shape = (typeof shapes)[number];
  const sig = shapes.map((s) => `${s.f.id}${s.ecx | 0}.${s.ecy | 0}.${s.ex | 0}.${s.ey | 0}`).join();

  const envelopes = useMemo(() => {
    if (!p.outlines) return [];
    const by = new Map<Family, [number, number][]>();
    for (const s of shapes) {
      const arr = by.get(s.f.family) ?? [];
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; arr.push([s.ecx + Math.cos(a) * (s.ex + 12), s.ecy + Math.sin(a) * (s.ey + 12)]); }
      by.set(s.f.family, arr);
    }
    const path = line().curve(curveCatmullRomClosed.alpha(0.5));
    return [...by.entries()].map(([fam, pp]) => ({ fam, d: path(polygonHull(pp) ?? pp) ?? '' }));
  }, [sig, p.outlines]);

  // Greedy label placement: pinned/compared first, then reachable, then larger marks.
  const placed = useMemo(() => {
    const boxes: number[][] = [];
    const out = new Map<string, { x: number; y: number; anchor: 'start' | 'end' | 'middle' }>();
    const fs = narrow ? 10.5 : 11.5, cw = fs * 0.6;
    const hit = (b: number[]) => b[0] < m.l + 2 || b[2] > w - m.r - 2 || b[1] < m.t || b[3] > h - m.b
      || boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    if (p.mode === 'dots') for (const s of shapes) if (s.visible) boxes.push([s.ecx - s.ex, s.ecy - s.ey, s.ecx + s.ex, s.ecy + s.ey]);
    const pri = (s: Shape) => (s.f.id === selected || compare.includes(s.f.id) ? 0 : 10) + (s.blocked.length ? 5 : 0);
    const order = shapes.filter((s) => s.visible).sort((a, z) => pri(a) - pri(z) || z.ex * z.ey - a.ex * a.ey);
    for (const s of order) {
      const tw = s.f.name.length * cw + 4, th = fs + 3, g = 3;
      const R = s.ex + g, U = s.ey + g;
      const cands: { x: number; y: number; anchor: 'start' | 'end' | 'middle'; b: number[] }[] = [
        { x: s.ecx + R, y: s.ecy, anchor: 'start', b: [s.ecx + R, s.ecy - th / 2, s.ecx + R + tw, s.ecy + th / 2] },
        { x: s.ecx - R, y: s.ecy, anchor: 'end', b: [s.ecx - R - tw, s.ecy - th / 2, s.ecx - R, s.ecy + th / 2] },
        { x: s.ecx, y: s.ecy - U - th / 2, anchor: 'middle', b: [s.ecx - tw / 2, s.ecy - U - th, s.ecx + tw / 2, s.ecy - U] },
        { x: s.ecx, y: s.ecy + U + th / 2, anchor: 'middle', b: [s.ecx - tw / 2, s.ecy + U, s.ecx + tw / 2, s.ecy + U + th] },
      ];
      const c = cands.find((c) => !hit(c.b));
      if (c) { boxes.push(c.b); out.set(s.f.id, c); }
    }
    return out;
  }, [sig, w, h, selected, compare.join()]);
  const visibleCount = shapes.filter((s) => s.visible).length;
  const hiddenLabels = visibleCount - placed.size;

  const hov = shapes.find((s) => s.f.id === hover);
  const sel = shapes.find((s) => s.f.id === selected);
  const faded = (s: Shape) => (hover && s.f.id !== hover && s.f.id !== selected) || (hoverFam && s.f.family !== hoverFam) || undefined;
  const xt = niceTicks(x0, x1, isLogX, narrow ? 4 : 8), yt = niceTicks(y0, y1, isLogY, narrow ? 5 : 7);

  // Two fingers zoom and move the chart; one finger still scrolls the page.
  const live = useRef({ sx, sy, fullX, fullY, m, w, h });
  live.current = { sx, sy, fullX, fullY, m, w, h };
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    let s: (typeof live.current & { cx: number; cy: number; d: number }) | null = null;
    const read = (e: TouchEvent) => {
      const r = el.getBoundingClientRect(), [a, b] = [e.touches[0], e.touches[1]];
      return { cx: (a.clientX + b.clientX) / 2 - r.left, cy: (a.clientY + b.clientY) / 2 - r.top, d: Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
    };
    const start = (e: TouchEvent) => { s = e.touches.length === 2 ? { ...live.current, ...read(e) } : null; };
    const pinch = (e: TouchEvent) => {
      if (!s || e.touches.length !== 2) return;
      e.preventDefault();
      const g = s, t = read(e), k = g.d / t.d;
      const fit = ([lo, hi]: number[], [min, max]: number[]): [number, number] => [Math.max(min, Math.min(lo, max)), Math.min(max, Math.max(hi, min))];
      const x = fit([t.cx, t.cx].map((c, i) => g.sx.invert(g.cx + ((i ? g.w - g.m.r : g.m.l) - c) * k)), g.fullX);
      const y = fit([t.cy, t.cy].map((c, i) => g.sy.invert(g.cy + ((i ? g.m.t : g.h - g.m.b) - c) * k)), g.fullY);
      const all = x[0] <= g.fullX[0] && x[1] >= g.fullX[1] && y[0] <= g.fullY[0] && y[1] >= g.fullY[1];
      if (all) setZoom(null);
      else if (x[1] - x[0] > (g.fullX[1] - g.fullX[0]) / 400 && y[1] - y[0] > (g.fullY[1] - g.fullY[0]) / 400) setZoom({ x, y });
    };
    const end = () => { s = null; };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', pinch, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', pinch); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); };
  }, []);
  // A finger is wider than a dot: a tap picks the nearest one.
  const tapNearest = (e: React.MouseEvent) => {
    if (!touch) return;
    const r = svgRef.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const near = shapes.filter((s) => s.visible).map((s) => ({ id: s.f.id, d: Math.hypot(s.ecx - x, s.ecy - y) - Math.max(s.ex, s.ey) })).sort((a, b) => a.d - b.d)[0];
    setSelected(near && near.d < 24 && near.id !== selected ? near.id : null);
  };

  // On phones the picked dot's card floats over the page. If it lands on the dot, scroll the dot clear.
  useEffect(() => {
    const card = document.querySelector<HTMLElement>('.sel-card:not([data-empty])'), dot = shapes.find((s) => s.f.id === selected);
    if (!card || !dot || getComputedStyle(card).position !== 'fixed') return;
    const under = svgRef.current!.getBoundingClientRect().top + dot.ecy + 40 - (innerHeight - parseFloat(getComputedStyle(card).bottom) - card.offsetHeight);
    if (under > 0) scrollBy({ top: under, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [selected]);

  // Mouse drag to zoom.
  const local = (e: React.PointerEvent) => { const r = svgRef.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || (e.target as Element).closest('.mat')) return;
    const [x, y] = local(e);
    if (x < m.l || x > w - m.r || y < m.t || y > h - m.b) return;
    svgRef.current?.setPointerCapture(e.pointerId);
    setBrush({ x0: x, y0: y, x1: x, y1: y });
  };
  const move = (e: React.PointerEvent) => {
    const brush = brushRef.current;
    if (!brush) return;
    const [x, y] = local(e);
    setBrush({ ...brush, x1: Math.max(m.l, Math.min(w - m.r, x)), y1: Math.max(m.t, Math.min(h - m.b, y)) });
  };
  const up = (e: React.PointerEvent) => {
    if (brushRef.current) move(e);
    const brush = brushRef.current;
    if (!brush) return;
    const dx = Math.abs(brush.x1 - brush.x0), dy = Math.abs(brush.y1 - brush.y0);
    if (dx > 12 && dy > 12) {
      setZoom({
        x: [sx.invert(brush.x0), sx.invert(brush.x1)].sort((a, b) => a - b) as [number, number],
        y: [sy.invert(brush.y0), sy.invert(brush.y1)].sort((a, b) => a - b) as [number, number],
      });
    } else setSelected(null);
    setBrush(null);
  };

  const axisPick = (label: string, key: 'x' | 'y') => {
    const log = key === 'x' ? isLogX : isLogY;
    const A = key === 'x' ? X : Y;
    return (
      <div className="axis-pick">
        <span className="axis-pick-label">{label}</span>
        <Select value={p[key]} aria-label={`${label} axis`} onChange={(e) => set(key === 'x' ? { x: e.target.value, logX: null } : { y: e.target.value, logY: null })}>
          {METRICS.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
        </Select>
        <InfoTip k={A.key} label={A.label} />
        <button className="mini-toggle" aria-pressed={log} title={`Show ${A.label.toLowerCase()} on a log scale`}
          onClick={() => set(key === 'x' ? { logX: !log } : { logY: !log })}>Log</button>
      </div>
    );
  };

  return (
    <section className="ashby">
      <header className="ashby-head">
        <h1>Ashby chart</h1>
        <div className="presets" role="group" aria-label="Common comparisons">
          {PRESETS.map((pr) => (
            <button key={pr.label} className="tag" aria-pressed={pr.x === p.x && pr.y === p.y}
              onClick={() => set({ x: pr.x, y: pr.y, logX: null, logY: null })}>{pr.label}</button>
          ))}
        </div>
      </header>

      <button className="chart-opts" aria-expanded={opts} onClick={() => setOpts(!opts)}>
        <b>Axes</b><span>{Y.label} by {X.label.toLowerCase()}</span><ChevronDown size={16} aria-hidden />
      </button>
      <div className="ashby-bar" data-open={opts || undefined}>
        <span className="props-key">Properties<InfoTip k="legend" label="all properties" wide /></span>
        <div className="axis-group">
          {axisPick('Up', 'y')}
          <button className="icon-btn sm swap" onClick={() => set({ x: p.y, y: p.x, logX: p.logY, logY: p.logX })} aria-label="Swap axes" title="Swap axes"><ArrowLeftRight size={15} /></button>
          {axisPick('Across', 'x')}
        </div>
        <div className="view-group">
          <div className="seg" role="radiogroup" aria-label="Draw materials as">
            <button role="radio" aria-checked={p.mode === 'dots'} onClick={() => set({ mode: 'dots' })}>Typical</button>
            <button role="radio" aria-checked={p.mode === 'ranges'} onClick={() => set({ mode: 'ranges' })}>Ranges</button>
          </div>
          {p.mode === 'dots' && (
            <div className="axis-pick">
              <span className="axis-pick-label">Size</span>
              <Select value={p.size} aria-label="Size dots by" onChange={(e) => set({ size: e.target.value })}>
                <option value="none">Same</option>
                <option value="cost">Cost</option>
                <option value="difficulty">Difficulty</option>
                <option value="heat">Heat</option>
              </Select>
            </div>
          )}
          <button className="mini-toggle" aria-pressed={p.outlines} onClick={() => set({ outlines: !p.outlines })}>Outlines</button>
        </div>
      </div>

      <div className="legend-chips" role="group" aria-label="Families shown">
        {(Object.keys(FAMILIES) as Family[]).filter((fam) => famCounts.get(fam)).map((fam) => {
          const on = shown(fam);
          return (
            <button key={fam} className="lchip" data-family={fam} data-off={!on || undefined} aria-pressed={p.fams.includes(fam)}
              onMouseEnter={() => on && setHoverFam(fam)} onMouseLeave={() => setHoverFam(null)}
              onClick={() => { setHoverFam(null); set({ fams: p.fams.includes(fam) ? p.fams.filter((x) => x !== fam) : [...p.fams, fam] }); }}>
              <span className="fam-band" aria-hidden />{FAMILIES[fam].label}<span className="lchip-n">{famCounts.get(fam)}</span>
            </button>
          );
        })}
        {p.fams.length > 0 ? <button className="reset" onClick={() => set({ fams: [] })}>Clear</button>
          : famCounts.has('metal') && <button className="reset" onClick={() => set({ fams: [...famCounts.keys()] })}>Include metals</button>}
      </div>

      {sel ? (
        <div className="sel-card" data-family={sel.f.family} aria-live="polite">
          <span className="fam-band" aria-hidden />
          <div className="sel-main">
            <b>{sel.f.name}</b>
            <span className="muted">{sel.f.chemicalName}{sel.blocked.length > 0 && <> · <span className="blocked-reason">{sel.blocked[0]}</span></>}</span>
          </div>
          <dl className="sel-vals">
            <div><dt>{Y.label}</dt><dd>{rangeText(Y, sel.f)}</dd></div>
            <div><dt>{X.label}</dt><dd>{rangeText(X, sel.f)}</dd></div>
          </dl>
          <div className="sel-actions">
            <button className="btn" onClick={() => onOpen(sel.f.id)}><FileText size={15} />Datasheet</button>
            <button className="btn" data-primary={!compare.includes(sel.f.id) || undefined} aria-pressed={compare.includes(sel.f.id)} onClick={() => onCompare(sel.f.id)}>
              {compare.includes(sel.f.id) ? <Check size={15} /> : <Plus size={15} />}{compare.includes(sel.f.id) ? 'In compare' : 'Compare'}
            </button>
            <button className="icon-btn sm" onClick={() => setSelected(null)} aria-label="Unpin"><Close size={15} /></button>
          </div>
        </div>
      ) : (
        <p className="muted small ashby-note sel-card" data-empty>
          Dots are typical values; whiskers span each material’s range. {touch ? 'Tap a dot for its numbers; pinch to zoom.' : 'Drag across the chart to zoom; click a dot to pin it.'}
          {hiddenLabels > 0 && ` ${hiddenLabels} label${hiddenLabels > 1 ? 's' : ''} hidden to avoid overlap. Zoom in${touch ? '' : ', hover'} or pick a family to read them.`}
          {excluded > 0 && ` ${excluded} material${excluded > 1 ? 's' : ''} without data on these axes not shown.`}
        </p>
      )}
      <div className="ashby-plot" ref={wrap} data-mode={p.mode} data-brushing={brush ? true : undefined}>
        {zoom && <button className="btn zoom-reset" onClick={() => setZoom(null)}><ZoomOut size={15} />Reset zoom</button>}
        <svg ref={svgRef} width={w} height={h} role="img" aria-label={`${Y.label} against ${X.label} for ${visibleCount} materials`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={() => setHover(null)} onClick={tapNearest}>
          <defs><clipPath id="plot-clip"><rect x={m.l} y={m.t - 6} width={w - m.l - m.r} height={h - m.t - m.b + 6} /></clipPath></defs>
          {yt.map((v) => <g key={`y${v}`}><line x1={m.l} x2={w - m.r} y1={sy(v)} y2={sy(v)} className="grid" /><text x={m.l - 8} y={sy(v)} className="tick" textAnchor="end" dominantBaseline="middle">{tickFmt(v)}</text></g>)}
          {xt.map((v) => <g key={`x${v}`}><line y1={m.t} y2={h - m.b} x1={sx(v)} x2={sx(v)} className="grid" /><text y={h - m.b + 18} x={sx(v)} className="tick" textAnchor="middle">{tickFmt(v)}</text></g>)}
          <text x={w - m.r} y={h - 6} className="axis-title" textAnchor="end">{X.label} ({X.unit}){isLogX ? ' · log' : ''} →</text>
          <text transform={`translate(${narrow ? 11 : 14} ${m.t}) rotate(-90)`} className="axis-title" textAnchor="end">{Y.label} ({Y.unit}){isLogY ? ' · log' : ''} →</text>

          <g clipPath="url(#plot-clip)">
            {envelopes.map((e) => <path key={e.fam} d={e.d} className="envelope" data-family={e.fam} data-faded={(hoverFam && hoverFam !== e.fam) || undefined} />)}
            {p.mode === 'dots' && shapes.map((s) => (
              <g key={`w${s.f.id}`} className="whisker" data-family={s.f.family} data-faded={faded(s)} data-on={s.f.id === hover || s.f.id === selected || undefined}>
                <line x1={s.left} x2={s.right} y1={s.cy} y2={s.cy} /><line x1={s.cx} x2={s.cx} y1={s.top} y2={s.bottom} />
              </g>
            ))}
            {p.mode === 'dots' && [sel, hov].filter((x, i, a): x is Shape => !!x && a.indexOf(x) === i).map((s) => (
              <rect key={`r${s.f.id}`} className="range-box" data-family={s.f.family} x={s.left} y={s.top} width={Math.max(2, s.right - s.left)} height={Math.max(2, s.bottom - s.top)} rx={3} />
            ))}
            {[...shapes].sort((a, z) => +(a.f.id === hover || a.f.id === selected) - +(z.f.id === hover || z.f.id === selected)).map((s) => (
              <g key={s.f.id} className="mat" data-family={s.f.family} data-blocked={s.blocked.length > 0 || undefined}
                data-faded={faded(s)} data-hover={s.f.id === hover || undefined}
                data-selected={s.f.id === selected || undefined} data-tray={compare.includes(s.f.id) || undefined}
                onPointerEnter={(e) => e.pointerType === 'mouse' && !brush && setHover(s.f.id)} onPointerLeave={() => setHover(null)}
                onClick={(e) => !touch && (e.shiftKey ? onCompare(s.f.id) : setSelected(s.f.id === selected ? null : s.f.id))}
                tabIndex={s.visible ? 0 : -1} role="button" aria-label={`${s.f.name}: ${Y.label} ${rangeText(Y, s.f)}, ${X.label} ${rangeText(X, s.f)}`}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(s.f.id); } }}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && setHover(s.f.id)} onBlur={() => setHover(null)}>
                <circle cx={s.ecx} cy={s.ecy} r={Math.max(s.ex, s.ey, 11)} className="hit" />
                <ellipse cx={s.ecx} cy={s.ecy} rx={s.ex} ry={s.ey} />
              </g>
            ))}
            <g aria-hidden className="labels">
              {shapes.map((s) => {
                const pl = placed.get(s.f.id);
                const on = s.f.id === hover || s.f.id === selected;
                const cls = `mat-label${on ? ' on' : ''}${s.blocked.length ? ' dim' : ''}${faded(s) ? ' faded' : ''}`;
                if (pl) return <text key={s.f.id} x={pl.x} y={pl.y} textAnchor={pl.anchor} dominantBaseline="middle" className={cls}>{s.f.name}</text>;
                if (on) {
                  const right = s.ecx + s.ex + 160 < w;
                  return <text key={s.f.id} x={right ? s.ecx + s.ex + 5 : s.ecx - s.ex - 5} y={s.ecy} textAnchor={right ? 'start' : 'end'} dominantBaseline="middle" className={cls + ' forced'}>{s.f.name}</text>;
                }
                return null;
              })}
            </g>
            {brush && <rect className="brush" x={Math.min(brush.x0, brush.x1)} y={Math.min(brush.y0, brush.y1)} width={Math.abs(brush.x1 - brush.x0)} height={Math.abs(brush.y1 - brush.y0)} />}
          </g>
        </svg>
        {hov && !brush && hov.f.id !== selected && (
          <div className="tip" data-family={hov.f.family}
            style={{ left: hov.cx + 250 > w ? Math.max(4, hov.cx - 246) : hov.cx + 16, top: Math.min(Math.max(hov.cy - 60, 6), h - 140) }}>
            <b>{hov.f.name}</b>
            <span className="tip-fam">{hov.f.chemicalName}</span>
            <span>{Y.label}: <strong>{rangeText(Y, hov.f)}</strong></span>
            <span>{X.label}: <strong>{rangeText(X, hov.f)}</strong></span>
            {hov.blocked.length > 0 && <span className="blocked-reason">{hov.blocked[0]}</span>}
            <span className="tip-hint">Click to pin · Shift-click to compare</span>
          </div>
        )}
      </div>

    </section>
  );
}
