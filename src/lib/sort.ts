import { AVAILABILITY, availabilityOf, type Filament } from '../data/types';
import { AXES, sortValue } from './scales';

export type Sort = { key: string; dir: 1 | -1 };
/** Easiest to print first, so a newcomer starts at PLA. */
export const DEFAULT_SORT: Sort = { key: 'print', dir: 1 };

export const SORT_KEYS: { id: string; label: string; defaultDir: 1 | -1 }[] = [
  { id: 'name', label: 'Name', defaultDir: 1 },
  ...AXES.map((a) => ({ id: a.key, label: a.label, defaultDir: (a.better === 'low' ? 1 : -1) as 1 | -1 })),
  { id: 'print', label: 'Print difficulty', defaultDir: 1 },
];
export const isSortKey = (k: string) => SORT_KEYS.some((s) => s.id === k);

const reach = (f: Filament) => f.family === 'support' ? 9 : Object.keys(AVAILABILITY).indexOf(availabilityOf(f));

export function sortRows<T extends { f: Filament }>(rows: T[], sort: Sort): T[] {
  if (sort.key === 'name') return [...rows].sort((a, b) => a.f.name.localeCompare(b.f.name) * sort.dir);
  // Equally easy (or hard): what you can buy anywhere comes first, supports last.
  if (sort.key === 'print') return [...rows].sort((a, b) => (a.f.ratings.difficulty - b.f.ratings.difficulty) * sort.dir || reach(a.f) - reach(b.f));
  const axis = AXES.find((a) => a.key === sort.key);
  if (!axis) return rows;
  return [...rows].sort((a, b) => {
    const va = sortValue(axis, a.f), vb = sortValue(axis, b.f);
    // No data goes last whichever way the column is sorted.
    if (Number.isNaN(va) || Number.isNaN(vb)) return Number.isNaN(va) && Number.isNaN(vb) ? 0 : Number.isNaN(va) ? 1 : -1;
    if (va === vb) return 0;
    if (!isFinite(va) && !isFinite(vb)) return 0;
    return (va > vb ? 1 : -1) * sort.dir;
  });
}
