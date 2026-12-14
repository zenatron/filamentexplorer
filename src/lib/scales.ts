import type { Filament, Range } from '../data/types';

/** A property column shared by every view, so a band means the same thing everywhere. */
export interface Axis {
  key: string;
  label: string;
  unit: string;
  get: (f: Filament) => Range | null;
  /** Value used when `get` returns null (e.g. no-break Izod pins to the top of the scale). */
  nullAs?: 'max' | 'none';
  nullLabel?: string;
  domain: [number, number];
  log?: boolean;
  fmt?: (v: number) => string;
  /** Which direction is better; 'neither' = trade-off, so no compare "winner". */
  better: 'high' | 'low' | 'neither';
}

const gpa = (v: number) => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) : (v / 1000).toFixed(2));

export const AXES: Axis[] = [
  { key: 'strength', label: 'Strength', unit: 'MPa', get: (f) => f.mech.tensileXY, domain: [0, 130], better: 'high' },
  { key: 'stiffness', label: 'Stiffness', unit: 'GPa', get: (f) => f.mech.flexModulus, domain: [10, 12000], log: true, fmt: gpa, better: 'neither' },
  { key: 'toughness', label: 'Toughness', unit: 'kJ/m²', get: (f) => f.mech.izod, nullAs: 'max', nullLabel: 'No break', domain: [1, 150], log: true, better: 'high' },
  { key: 'heat', label: 'Heat', unit: '°C', get: (f) => f.thermal.hdt, nullAs: 'none', nullLabel: 'n/a', domain: [20, 300], better: 'high' },
  { key: 'cost', label: 'Cost', unit: '$/kg', get: (f) => [f.env.cost[0], Math.round((f.env.cost[0] + f.env.cost[1]) / 2), f.env.cost[1]], domain: [10, 1000], log: true, better: 'low' },
];

export const AXIS_NOTES: Record<string, string> = {
  strength: 'Tensile strength, XY, ISO 527',
  stiffness: 'Flexural modulus, log scale',
  toughness: 'Notched Charpy or Izod impact, log scale',
  heat: 'Heat deflection @ 0.45 MPa, ISO 75',
  cost: 'Typical street price, log scale',
};

export function position(axis: Axis, v: number): number {
  const [a, b] = axis.domain;
  const t = axis.log ? (Math.log10(v) - Math.log10(a)) / (Math.log10(b) - Math.log10(a)) : (v - a) / (b - a);
  return Math.max(0, Math.min(1, t));
}

export function sortValue(axis: Axis, f: Filament): number {
  const r = axis.get(f);
  if (r) return r[1];
  return axis.nullAs === 'max' ? Infinity : -Infinity;
}

export const fmt = (axis: Axis, v: number) => (axis.fmt ? axis.fmt(v) : String(v));

/** Every plottable metric (Ashby axes, spec sheet). The five AXES above are the headline set. */
export const METRICS: Axis[] = [
  ...AXES,
  { key: 'strengthZ', label: 'Strength (Z)', unit: 'MPa', get: (f) => f.mech.tensileZ, nullAs: 'none', nullLabel: 'n/a', domain: [0, 130], better: 'high' },
  { key: 'elongation', label: 'Elongation', unit: '%', get: (f) => f.mech.elongation, domain: [1, 1000], log: true, better: 'neither' },
  { key: 'maxUse', label: 'Max use temp', unit: '°C', get: (f) => [f.thermal.maxUse, f.thermal.maxUse, f.thermal.maxUse], domain: [20, 300], better: 'high' },
  { key: 'density', label: 'Density', unit: 'g/cm³', get: (f) => [f.env.density, f.env.density, f.env.density], domain: [0.8, 3.5], log: true, fmt: (v) => v.toFixed(2), better: 'neither' },
  { key: 'difficulty', label: 'Print difficulty', unit: '/10', get: (f) => [f.ratings.difficulty, f.ratings.difficulty, f.ratings.difficulty], domain: [0.5, 10.5], better: 'low' },
  { key: 'nozzle', label: 'Nozzle temp', unit: '°C', get: (f) => [f.print.nozzle[0], Math.round((f.print.nozzle[0] + f.print.nozzle[1]) / 2), f.print.nozzle[1]], domain: [80, 460], better: 'low' },
];
export const metric = (key: string) => METRICS.find((m) => m.key === key)!;
