import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useModal } from '../lib/modal';
import { X, Check, Plus, Minus, Link2, ScatterChart, ArrowUpRight, ThermometerSun, Sparkles, Droplet, Paintbrush, TriangleAlert } from 'lucide-react';
import { AVAILABILITY, availabilityOf, FAMILIES, type Filament, type Range } from '../data/types';
import { byId } from '../data/filaments';
import { metric, fmt, nullText, type Axis } from '../lib/scales';
import { Band } from './Band';
import { InfoTip } from './InfoTip';
import { ToxicMark, fmtRange } from './SpecCard';
import { Hazards } from './PrintIcons';
import { postFor, ANNEAL_HOWTO, type PostStep } from '../data/post';
import { Rich } from './Rich';
import type { Limit } from '../lib/profile';
import type { Estimable } from '../data/sources';

interface Props {
  f: Filament;
  blocked: string[];
  limits: Limit[];
  inTray: boolean;
  onCompare: () => void;
  onClose: () => void;
  onOpen: (id: string) => void;
  onPlot: () => void;
}

const KIND: Record<string, string> = { easier: 'Easier', cheaper: 'Cheaper', upgrade: 'Upgrade', sidegrade: 'Sidegrade' };
const ENCL: Record<string, string> = { open: 'Not needed', passive: 'Enclosure', active: 'Heated chamber' };

const POST_ICON: Record<PostStep['kind'], ReactNode> = {
  anneal: <ThermometerSun size={15} />, smooth: <Sparkles size={15} />, support: <Droplet size={15} />, finish: <Paintbrush size={15} />, caution: <TriangleAlert size={15} />,
};

const EST_KEY: Record<string, Estimable> = { strength: 'tensileXY', strengthZ: 'tensileZ', stiffness: 'flexModulus', elongation: 'elongation', toughness: 'izod', heat: 'hdt' };

/** Marks a value no cited datasheet reports. Only shown on sourced materials. */
function Est({ f, k }: { f: Filament; k: Estimable }) {
  return f.estimated?.includes(k) ? <span className="est" title="No cited datasheet reports this; estimated">est.</span> : null;
}

const NoData = () => <span className="muted">No data</span>;

function Row({ axis, f, note }: { axis: Axis; f: Filament; note?: string }) {
  const r = axis.get(f) as Range | null;
  const ek = EST_KEY[axis.key];
  return (
    <div className="ss-row" data-family={f.family}>
      <div className="ss-label"><span className="ss-label-top">{axis.label}<InfoTip k={axis.key} label={axis.label} />{ek && <Est f={f} k={ek} />}</span>{note && <small>{note}</small>}</div>
      <div className="ss-band"><Band axis={axis} f={f} showValue={!!r} /></div>
      <div className="ss-range">{r ? <>{r[0] !== r[2] ? `${fmt(axis, r[0])}–${fmt(axis, r[2])}` : fmt(axis, r[0])} <span>{axis.unit}</span></> : <span>{nullText(axis, f)}</span>}</div>
    </div>
  );
}

function Rating({ label, v, k }: { label: string; v: number; k?: string }) {
  return (
    <div className="ss-rating">
      <span>{label}{k && <InfoTip k={k} label={label} />}</span>
      <span className="pips lg" aria-label={`${v} of 10`}>{Array.from({ length: 10 }, (_, i) => <i key={i} data-on={i < v || undefined} />)}</span>
      <b>{v}</b>
    </div>
  );
}

export function SpecSheet({ f, blocked, limits, inTray, onCompare, onClose, onOpen, onPlot }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useModal(ref, onClose);
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollTo(0, 0);
    setCopied(null);
  }, [f.id]);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const avail = availabilityOf(f);
  const base = f.basedOn ? byId[f.basedOn] : null;
  const fumes = f.env.fumes.level;
  const toxic = fumes === 'high' || fumes === 'extreme';
  const post = postFor(f);
  // Just this material: whoever opens it doesn't need your filters.
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}?m=${f.id}`); setCopied('yes'); } catch { setCopied('no'); }
  };

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="sheet" role="dialog" aria-modal="true" aria-label={`${f.name} datasheet`} data-family={f.family} ref={ref} tabIndex={-1}>
        <div className="sheet-bar">
          <span className="sheet-code">{f.code}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close datasheet"><X size={18} /></button>
        </div>

        <header className="ss-head">
          <p className="ss-family"><span className="fam-band" aria-hidden />{FAMILIES[f.family].label} · {f.morphology}{avail !== 'common' && <span className="avail-tag" title={AVAILABILITY[avail].hint}>{AVAILABILITY[avail].label}</span>}</p>
          <h2>{f.name}</h2>
          <p className="ss-chem">{f.chemicalName}</p>
          <p className="ss-summary"><Rich>{f.summary}</Rich></p>
          {blocked.length > 0 && <p className="ss-blocked">Your printer can’t print this: {blocked.map((b) => b[0].toLowerCase() + b.slice(1)).join(', ')}.</p>}
          <div className="ss-actions">
            <button className="btn" data-primary={!inTray || undefined} aria-pressed={inTray} onClick={onCompare}>
              {inTray ? <Check size={15} /> : <Plus size={15} />}{inTray ? 'In compare' : 'Add to compare'}
            </button>
            <button className="btn ghost" onClick={onPlot}><ScatterChart size={15} />Show on chart</button>
            <button className="btn ghost" onClick={copy}>{copied === 'yes' ? <Check size={15} /> : <Link2 size={15} />}<span aria-live="polite">{copied === 'yes' ? 'Copied' : copied === 'no' ? 'Couldn’t copy' : 'Copy link'}</span></button>
          </div>
        </header>

        {toxic && (
          <section className="ss-hazard" data-level="toxic">
            <ToxicMark size={28} />
            <div>
              <h3>Toxic fumes</h3>
              <p>{f.env.fumes.note}</p>
            </div>
          </section>
        )}

        {!!f.variants?.length && (
          <section className="ss-sec" aria-labelledby="ss-var-h">
            <h3 id="ss-var-h">Also sold as</h3>
            <ul className="ss-variants">
              {f.variants.map((x) => (
                <li key={x.name}><b>{x.name}</b>{x.maker && <span>{x.maker}</span>}{x.gone && <span className="avail-tag">Discontinued</span>}{x.note && <small>{x.note}</small>}</li>
              ))}
            </ul>
          </section>
        )}

        <section className="ss-sec">
          <h3>Mechanical</h3>
          <Row axis={metric('strength')} f={f} note="XY · ISO 527" />
          <Row axis={metric('strengthZ')} f={f} note="across layers" />
          <Row axis={metric('stiffness')} f={f} note={f.tensileStiffness ? 'tensile modulus, log' : 'flexural, log'} />
          <Row axis={metric('elongation')} f={f} note="at break, log" />
          <Row axis={metric('toughness')} f={f} note="notched impact, log" />
          {f.shore && <dl className="ss-kv"><div><dt>Shore hardness<InfoTip k="shore" label="Shore hardness" /></dt><dd>{f.shore}</dd></div></dl>}
        </section>

        <section className="ss-sec">
          <h3>Thermal</h3>
          <Row axis={metric('heat')} f={f} note="HDT @ 0.45 MPa" />
          <dl className="ss-kv">
            <div><dt>Glass transition (T<sub>g</sub>)<InfoTip k="tg" label="Glass transition" /><Est f={f} k="tg" /></dt><dd>{f.thermal.tg == null ? <NoData /> : f.family === 'metal' ? 'n/a (metal)' : `${f.thermal.tg} °C`}</dd></div>
            <div><dt>Max continuous use<InfoTip k="maxUse" label="Max continuous use" /></dt><dd>{f.thermal.maxUse == null ? <NoData /> : `${f.thermal.maxUse} °C`}</dd></div>
          </dl>
        </section>

        <section className="ss-sec">
          <h3>Printing</h3>
          <div className="ss-needs"><Hazards f={f} words optional size={15} /></div>
          <dl className="ss-kv">
            <div><dt>Nozzle<InfoTip k="nozzle" label="Nozzle" /></dt><dd>{fmtRange(...f.print.nozzle)} °C</dd></div>
            <div><dt>Bed<InfoTip k="bed" label="Bed" /></dt><dd>{fmtRange(...f.print.bed)} °C</dd></div>
            <div><dt>Chamber<InfoTip k="chamber" label="Chamber" /></dt><dd>{ENCL[f.print.chamber.type]}{f.print.chamber.temp ? ` · ${fmtRange(...f.print.chamber.temp)} °C` : ''}</dd></div>
            <div><dt>Nozzle material</dt><dd data-flag={limits.some((l) => l.kind === 'hardened') || undefined}>{f.print.hardenedNozzle ? 'Hardened required' : 'Brass is fine'}</dd></div>
            <div><dt>Extruder</dt><dd>{f.print.directDrive ? 'Direct drive' : 'Bowden OK'}</dd></div>
            <div><dt>Drying<InfoTip k="drying" label="Drying" /></dt><dd data-flag={limits.some((l) => l.kind === 'dryer') || undefined}>{f.print.drying.temp} °C for {f.print.drying.hours} h <small>· {f.env.moisture} moisture uptake</small></dd></div>
            {fumes !== 'low' && <div className="ss-kv-wide"><dt>Fumes</dt><dd>{f.env.fumes.note}</dd></div>}
          </dl>
          {base && <p className="ss-src-lead">Handling advice and ratings start from <button className="text-link" onClick={() => onOpen(base.id)}>{base.name}</button>, the closest common material. Check them against your spool.</p>}
        </section>

        {post.length > 0 && (
          <section className="ss-sec ss-post" aria-labelledby="ss-post-h">
            <h3 id="ss-post-h">Post-processing</h3>
            {post.some((p) => p.kind === 'anneal') && (
              <details className="ss-howto">
                <summary>How to anneal</summary>
                <ol>{ANNEAL_HOWTO.steps.map((t) => <li key={t}>{t}</li>)}</ol>
              </details>
            )}
            <ul className="ss-post-list">
              {post.map((p) => (
                <li key={p.title + p.kind} data-kind={p.kind}>
                  <span className="ss-post-ico" aria-hidden>{POST_ICON[p.kind]}</span>
                  <div>
                    <b>{p.title}</b>
                    <p>{p.text}</p>
                    {p.source && <a href={p.source.url} target="_blank" rel="noreferrer">{p.source.label}<ArrowUpRight size={12} aria-hidden /></a>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="ss-sec">
          <h3>Practical</h3>
          <dl className="ss-kv">
            <div><dt>Cost<InfoTip k="cost" label="Cost" /></dt><dd>{f.env.cost ? `$${fmtRange(...f.env.cost)} / kg` : <NoData />}</dd></div>
            <div><dt>Density<InfoTip k="density" label="Density" /><Est f={f} k="density" /></dt><dd>{f.env.density == null ? <NoData /> : `${f.env.density.toFixed(2)} g/cm³`}</dd></div>
          </dl>
          <div className="ss-ratings">
            <p className="ss-editorial">Ratings out of 10. These are editorial judgments, not measurements.</p>
            <Rating k="difficulty" label="Print difficulty" v={f.ratings.difficulty} />
            <Rating k="warping" label="Warping" v={f.ratings.warping} />
            <Rating k="layerAdhesion" label="Layer adhesion" v={f.ratings.layerAdhesion} />
            <Rating k="creep" label="Creep resistance" v={f.ratings.creep} />
            <Rating k="uv" label="UV resistance" v={f.ratings.uv} />
            <Rating k="chemical" label="Chemical resistance" v={f.ratings.chemical} />
          </div>
        </section>

        <section className="ss-sec ss-verdict" aria-label="Fit">
          <div className="sv-cell" data-side="for"><h3><Check size={13} strokeWidth={2.75} aria-hidden />Good for</h3>
            <ul className="sv-uses">{f.bestUseCases.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div className="sv-cell" data-side="against"><h3><X size={13} strokeWidth={2.75} aria-hidden />Avoid for</h3>
            <ul className="sv-uses">{f.avoidFor.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div className="sv-cell" data-side="for"><h3><Plus size={13} strokeWidth={2.75} aria-hidden />Strengths</h3>
            <ul className="sv-points">{f.pros.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></div>
          <div className="sv-cell" data-side="against"><h3><Minus size={13} strokeWidth={2.75} aria-hidden />Weaknesses</h3>
            <ul className="sv-points">{f.cons.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></div>
        </section>

        {f.alternatives.length > 0 && (
          <section className="ss-sec">
            <h3>Alternatives</h3>
            <div className="ss-alts">
              {f.alternatives.map((a) => {
                const g = byId[a.id];
                return (
                  <button key={a.id} className="ss-alt" data-family={g.family} onClick={() => onOpen(a.id)}>
                    <span className="alt-top"><span className="fam-band" aria-hidden /><b>{g.name}</b><span className="alt-kind" data-kind={a.kind}>{KIND[a.kind]}</span><ArrowUpRight size={14} /></span>
                    <span className="alt-note"><Rich>{a.note}</Rich></span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="ss-sec ss-sources" aria-labelledby="ss-src-h">
          <h3 id="ss-src-h">Sources</h3>
          {f.sources?.length ? (
            <>
              <p className="ss-src-lead">Ranges span these published sheets{f.missing ? '. Anything they leave out is marked No data rather than estimated.' : ', printed specimens unless noted.'} {!!f.estimated?.length && <>Values marked <span className="est">est.</span> are not in any of them. </>}Ratings are editorial.</p>
              <ul className="ss-src-list">
                {f.sources.map((s) => (
                  <li key={s.url + s.product}>
                    <a href={s.url} target="_blank" rel="noreferrer"><b>{s.by}</b> {s.product}<ArrowUpRight size={13} aria-hidden /></a>
                    {s.note && <small>{s.note}</small>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            f.missing ? <p className="ss-src-lead">No published datasheet was found, so no measurements are shown. Temperatures are typical for the base plastic.</p> : <p className="ss-src-lead">Not yet checked against a manufacturer datasheet. These are representative values for the material class; treat them as estimates.</p>
          )}
        </section>

        <footer className="ss-foot">
          Brand, slicer settings, annealing and moisture all move these numbers. Check the datasheet for the spool you buy.
        </footer>
      </aside>
    </>
  );
}
