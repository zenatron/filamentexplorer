import { availabilityOf, type DataField, type Filament } from '../data/types';
import { metric, position, fmt } from './scales';

export type EnvId = 'indoor' | 'outdoor' | 'hot' | 'cold' | 'chemical';
export type MechId = 'strong' | 'light' | 'esd' | 'fr' | 'rigid' | 'impact' | 'flexible' | 'creep' | 'friction';
export type Budget = 'budget' | 'balanced' | 'performance';

export interface Needs { env: EnvId[]; mech: MechId[]; budget: Budget }
export const DEFAULT_NEEDS: Needs = { env: ['indoor'], mech: [], budget: 'balanced' };

/** Common parts, as a starting point. Picking one sets the needs below it. */
export const STARTERS: { label: string; needs: Needs }[] = [
  { label: 'Display model', needs: { env: ['indoor'], mech: [], budget: 'balanced' } },
  { label: 'Wall bracket', needs: { env: ['indoor'], mech: ['strong', 'creep'], budget: 'balanced' } },
  { label: 'Garden or outdoor', needs: { env: ['outdoor'], mech: [], budget: 'balanced' } },
  { label: 'Car interior', needs: { env: ['outdoor', 'hot'], mech: [], budget: 'balanced' } },
  { label: 'Gears and bushings', needs: { env: ['indoor'], mech: ['friction', 'strong'], budget: 'balanced' } },
  { label: 'Gasket or grip', needs: { env: ['indoor'], mech: ['flexible'], budget: 'balanced' } },
  { label: 'Tool or jig', needs: { env: ['indoor'], mech: ['rigid', 'strong', 'impact'], budget: 'balanced' } },
  { label: 'RC plane or drone', needs: { env: ['indoor'], mech: ['light'], budget: 'balanced' } },
  { label: 'Electronics tray', needs: { env: ['indoor'], mech: ['esd'], budget: 'performance' } },
];
export const sameNeeds = (a: Needs, b: Needs) => a.budget === b.budget && [...a.env].sort().join() === [...b.env].sort().join() && [...a.mech].sort().join() === [...b.mech].sort().join();

interface Criterion {
  id: string;
  label: string;
  /** 0–1 */
  score: (f: Filament) => number;
  /** Why it is ruled out, or null. */
  fail?: (f: Filament) => string | null;
  /** True when the values this criterion needs are not published. */
  unknown?: (f: Filament) => boolean;
  /** Short fact used in explanations. */
  fact: (f: Filament) => string;
}

const pos = (k: string, f: Filament) => { const a = metric(k); const r = a.get(f); return r ? position(a, r[1]) : a.nullAs === 'max' ? 1 : 0; };
const heatOf = (f: Filament) => f.thermal.hdt?.[1] ?? f.thermal.maxUse ?? 0;
const lacks = (...ks: DataField[]) => (f: Filament) => ks.some((k) => f.missing?.includes(k));
const friction = (f: Filament) => FRICTION[f.id] ?? (f.traits?.includes('low-friction') ? 0.9 : 0.3);
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const izod = (f: Filament) => (f.mech.izod ? `${f.mech.izod[1]} kJ/m² notched impact` : 'no break in impact tests');
const gpa = (f: Filament) => (f.mech.flexModulus ? `${fmt(metric('stiffness'), f.mech.flexModulus[1])} GPa ${f.tensileStiffness ? 'tensile' : 'flexural'} modulus` : 'stiffness unknown');

const FRICTION: Record<string, number> = { pom: 1, pa6: 0.9, pa12: 0.9, 'pa-pet': 0.75, 'pa6-cf': 0.7, 'pa12-cf': 0.75, 'paht-cf': 0.7, 'pa6-gf': 0.7, 'ppa-cf': 0.7, 'ppa-gf': 0.7, peek: 0.85, 'cf-peek': 0.8, pekk: 0.8, pet: 0.55, hdpe: 0.7, pp: 0.6 };

export const ENV: Record<EnvId, Criterion & { hint: string }> = {
  indoor: { id: 'indoor', label: 'Indoors', hint: 'Room temperature, no sun', score: () => 1, fact: () => '' },
  outdoor: {
    id: 'outdoor', label: 'Outdoors / UV', hint: 'Sun and weather for years',
    score: (f) => f.ratings.uv / 10,
    fail: (f) => (f.ratings.uv < 6 ? `UV resistance only ${f.ratings.uv}/10` : null),
    fact: (f) => `UV ${f.ratings.uv}/10`,
  },
  hot: {
    id: 'hot', label: 'Hot car / engine', hint: 'Above 80 °C',
    unknown: (f) => !f.thermal.hdt && f.thermal.maxUse == null,
    score: (f) => clamp((heatOf(f) - 60) / 160),
    fail: (f) => (heatOf(f) < 90 ? `softens around ${heatOf(f)} °C` : null),
    fact: (f) => (f.thermal.hdt ? `HDT ${f.thermal.hdt[1]} °C` : `use to ${f.thermal.maxUse} °C`),
  },
  cold: {
    id: 'cold', label: 'Sub-zero', hint: 'Impacts below freezing',
    unknown: lacks('izod'),
    score: (f) => 0.65 * pos('toughness', f) + 0.35 * pos('elongation', f),
    fail: (f) => ((f.mech.izod?.[1] ?? 99) < 4.5 && (f.mech.elongation?.[1] ?? 99) < 6 ? 'brittle, worse in the cold' : null),
    fact: izod,
  },
  chemical: {
    id: 'chemical', label: 'Harsh chemicals', hint: 'Fuels, solvents, acids',
    score: (f) => f.ratings.chemical / 10,
    fail: (f) => (f.ratings.chemical < 7 ? `chemical resistance ${f.ratings.chemical}/10` : null),
    fact: (f) => `chemical resistance ${f.ratings.chemical}/10`,
  },
};

export const MECH: Record<MechId, Criterion & { hint: string }> = {
  strong: {
    id: 'strong', label: 'Strong', hint: 'Carries a heavy load',
    unknown: lacks('tensileXY'),
    score: (f) => pos('strength', f),
    fail: (f) => ((f.mech.tensileXY?.[1] ?? 0) < 35 ? `only ${f.mech.tensileXY?.[1] ?? 0} MPa strong` : null),
    fact: (f) => `${f.mech.tensileXY?.[1]} MPa strength`,
  },
  rigid: {
    id: 'rigid', label: 'Rigid', hint: 'Doesn’t bend under load',
    unknown: lacks('flexModulus'),
    score: (f) => pos('stiffness', f),
    fail: (f) => ((f.mech.flexModulus?.[1] ?? 0) < 1000 ? 'too flexible' : null),
    fact: gpa,
  },
  impact: {
    id: 'impact', label: 'Survives drops', hint: 'Impact and shock',
    unknown: lacks('izod'),
    score: (f) => pos('toughness', f),
    fail: (f) => ((f.mech.izod?.[1] ?? 99) < 5 ? `brittle (${izod(f)})` : null),
    fact: izod,
  },
  flexible: {
    id: 'flexible', label: 'Flexible', hint: 'Rubbery, bends back',
    score: (f) => 1 - pos('stiffness', f),
    unknown: lacks('flexModulus'),
    fail: (f) => ((f.mech.flexModulus?.[1] ?? 0) >= 500 ? 'rigid, not rubbery' : null),
    fact: (f) => (f.mech.elongation ? `${f.mech.elongation[1]}% elongation` : 'rubbery'),
  },
  creep: {
    id: 'creep', label: 'Constant load', hint: 'Holds shape for months',
    score: (f) => f.ratings.creep / 10,
    fail: (f) => (f.ratings.creep < 6 ? `creep resistance ${f.ratings.creep}/10` : null),
    fact: (f) => `creep resistance ${f.ratings.creep}/10`,
  },
  friction: {
    id: 'friction', label: 'Gears / sliding', hint: 'Low friction, wears well',
    score: friction,
    fact: (f) => (friction(f) >= 0.8 ? 'naturally slippery' : 'decent wear'),
  },
  light: {
    id: 'light', label: 'Lightweight', hint: 'Drones, planes, wearables',
    unknown: lacks('density'),
    // 0.6 g/cm³ (foamed) scores 1, 1.4 scores 0.
    score: (f) => clamp((1.4 - (f.env.density ?? 1.4)) / 0.8),
    fail: (f) => ((f.env.density ?? 9) > 1.3 ? `heavy (${f.env.density} g/cm³)` : null),
    fact: (f) => `${f.env.density} g/cm³`,
  },
  esd: {
    id: 'esd', label: 'ESD-safe', hint: 'Holds bare electronics',
    score: () => 1, fail: (f) => (f.traits?.includes('esd') ? null : 'not ESD-safe'), fact: () => 'static-dissipative',
  },
  fr: {
    id: 'fr', label: 'Flame-retardant', hint: 'Puts itself out',
    score: () => 1, fail: (f) => (f.traits?.includes('flame-retardant') ? null : 'not flame-retardant'), fact: () => 'self-extinguishing',
  },
};

export const BUDGETS: Record<Budget, { label: string; hint: string; weight: number; ease: number; cap?: number }> = {
  budget: { label: 'Budget', hint: 'Under $30/kg', weight: 1, ease: 0.6, cap: 30 },
  balanced: { label: 'Balanced', hint: 'Price matters a bit', weight: 0.5, ease: 0.5 },
  performance: { label: 'Performance first', hint: 'No price limit', weight: 0, ease: 0.2 },
};

export interface Part { label: string; score: number; weight: number }
export interface Match {
  f: Filament;
  score: number;
  parts: Part[];
  why: string;
  watch: string[];
  fails: string[];
  blocked: string[];
}

export function rank(all: { f: Filament; blocked: string[] }[], needs: Needs, limit = 5): { top: Match[]; fits: number; ruledOut: number; outOfReach: Match[] } {
  const crits = [...needs.env.filter((e) => e !== 'indoor').map((e) => ENV[e]), ...needs.mech.map((m) => MECH[m])];
  const b = BUDGETS[needs.budget];
  const scored: Match[] = all.map(({ f, blocked }) => {
    const cost = f.env.cost ? `$${f.env.cost[0]}–${f.env.cost[1]}/kg` : 'price unknown';
    // An unpublished value is not a zero: say it is unknown rather than scoring it.
    const fails = crits.map((c) => (c.unknown?.(f) ? `no published data for “${c.label.toLowerCase()}”` : c.fail?.(f))).filter((x): x is string => !!x);
    if (b.cap && (!f.env.cost || f.env.cost[0] > b.cap)) fails.push(f.env.cost ? `costs $${f.env.cost[0]}+/kg` : 'price unknown');
    if (availabilityOf(f) === 'discontinued') fails.push('no longer sold');
    // Sinterable metals and ceramics are a different process (debind + furnace); the matcher ranks printable plastics.
    if (f.traits?.includes('sinter')) fails.push('needs a debind-and-sinter service');
    if (f.family === 'support') fails.push('a support material, not for parts');
    const parts: Part[] = crits.map((c) => ({ label: c.label, score: c.score(f), weight: 1 }));
    if (b.weight) parts.push({ label: 'Price', score: f.env.cost ? 1 - pos('cost', f) : 0, weight: b.weight });
    parts.push({ label: 'Ease of printing', score: (10 - f.ratings.difficulty) / 9, weight: b.ease });
    const wsum = parts.reduce((s, p) => s + p.weight, 0);
    // Two equal candidates: prefer the one you can buy anywhere, unless cost is no object.
    const rare = b.weight > 0 && availabilityOf(f) !== 'common';
    const score = (parts.reduce((s, p) => s + p.score * p.weight, 0) / wsum) * (rare ? 0.9 : 1);

    const strong = crits.map((c) => ({ c, s: c.score(f) })).sort((a, z) => z.s - a.s).slice(0, 2).filter((x) => x.s >= 0.5);
    const why = strong.length
      ? `Good where you need it: ${strong.map((x) => x.c.fact(f)).join(' and ')}.`
      : f.ratings.difficulty <= 3 ? `Easy to print and ${cost}.` : `A balanced fit for these needs.`;

    const watch: string[] = [];
    const weak = crits.map((c) => ({ c, s: c.score(f) })).sort((a, z) => a.s - z.s)[0];
    if (weak && weak.s < 0.45) watch.push(`Weakest on ${weak.c.label.toLowerCase()} (${weak.c.fact(f)})`);
    // Fumes, drying, enclosure etc. render as the shared printing chips; these are the extra notes.
    if (f.ratings.difficulty >= 8) watch.push(`Hard to print (${f.ratings.difficulty}/10)`);
    if (needs.budget !== 'budget' && f.env.cost && f.env.cost[0] >= 80) watch.push(cost);
    if (availabilityOf(f) === 'niche') watch.push('Niche: one or two makers');

    return { f, score, parts, why, watch: watch.slice(0, 3), fails, blocked };
  });
  const eligible = scored.filter((m) => !m.fails.length).sort((a, z) => z.score - a.score);
  const reachable = eligible.filter((m) => !m.blocked.length);
  const outOfReach = eligible.filter((m) => m.blocked.length && m.score > (reachable[4]?.score ?? 0)).slice(0, 2);
  return { top: reachable.slice(0, limit), fits: reachable.length, ruledOut: scored.length - eligible.length, outOfReach };
}
