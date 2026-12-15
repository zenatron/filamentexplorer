import type { Family, Filament } from '../data/types';

export interface Filters {
  query: string;
  families: Family[]; // empty = all
  maxCost: number;
  minHdt: number;
  minUv: number;
  tags: TagId[];
}

export type TagId = 'outdoor' | 'low-creep' | 'impact' | 'chemical' | 'flexible' | 'low-friction' | 'high-heat' | 'easy' | 'esd' | 'fr' | 'light';

export const TAGS: { id: TagId; label: string; test: (f: Filament) => boolean }[] = [
  { id: 'easy', label: 'Easy to print', test: (f) => f.ratings.difficulty <= 3 },
  { id: 'outdoor', label: 'Outdoor ready', test: (f) => f.ratings.uv >= 7 },
  { id: 'high-heat', label: 'High heat', test: (f) => (f.thermal.hdt?.[1] ?? 0) >= 120 },
  { id: 'impact', label: 'Impact resistant', test: (f) => f.mech.izod === null || f.mech.izod[1] >= 10 },
  { id: 'low-creep', label: 'Low creep', test: (f) => f.ratings.creep >= 7 },
  { id: 'chemical', label: 'Chemical proof', test: (f) => f.ratings.chemical >= 8 },
  { id: 'flexible', label: 'Flexible', test: (f) => f.mech.flexModulus[1] < 500 },
  { id: 'low-friction', label: 'Low friction', test: (f) => f.id === 'pom' || f.family === 'polyamide' },
  { id: 'esd', label: 'ESD-safe', test: (f) => !!f.traits?.some((t) => t === 'esd' || t === 'conductive') },
  { id: 'fr', label: 'Flame-retardant', test: (f) => !!f.traits?.includes('flame-retardant') },
  { id: 'light', label: 'Lightweight', test: (f) => f.env.density < 1.05 },
];

export const DEFAULT_FILTERS: Filters = { query: '', families: [], maxCost: 1000, minHdt: 0, minUv: 1, tags: [] };

export function matches(f: Filament, x: Filters): boolean {
  if (x.families.length && !x.families.includes(f.family)) return false;
  if (f.env.cost[0] > x.maxCost) return false;
  if (x.minHdt > 0 && (f.thermal.hdt?.[1] ?? -Infinity) < x.minHdt) return false;
  if (f.ratings.uv < x.minUv) return false;
  for (const t of x.tags) if (!TAGS.find((d) => d.id === t)!.test(f)) return false;
  const q = x.query.trim().toLowerCase();
  if (q) {
    const hay = [f.name, f.chemicalName, f.family, f.summary, ...f.bestUseCases, ...(f.aliases ?? [])].join(' ').toLowerCase();
    if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}
