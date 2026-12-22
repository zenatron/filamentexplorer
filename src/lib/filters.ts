import { AVAILABILITY, availabilityOf, FAMILIES, type Availability, type Family, type Filament, type Variant } from '../data/types';
import { PRINT_ICONS } from '../components/PrintIcons';

/** A printing or material property (see PRINT_ICONS): required, or (not) excluded. */
export interface PropFilter { id: string; not?: boolean }

export interface Filters {
  query: string;
  families: Family[]; // empty = all
  maxCost: number;
  minHdt: number;
  minUv: number;
  tags: TagId[];
  props: PropFilter[];
  availability: Availability[]; // empty = all
}

/** Top of the price filter: means “any price”, including the four-figure exotics. */
export const ANY_COST = 1000;

export type TagId = 'outdoor' | 'low-creep' | 'impact' | 'chemical' | 'low-friction' | 'high-heat' | 'easy' | 'light';

export const TAGS: { id: TagId; label: string; test: (f: Filament) => boolean }[] = [
  { id: 'easy', label: 'Easy to print', test: (f) => f.ratings.difficulty <= 3 },
  { id: 'outdoor', label: 'Outdoor ready', test: (f) => f.ratings.uv >= 7 },
  { id: 'high-heat', label: 'High heat', test: (f) => (f.thermal.hdt?.[1] ?? 0) >= 120 },
  { id: 'impact', label: 'Impact resistant', test: (f) => (f.mech.izod ? f.mech.izod[1] >= 10 : !f.missing?.includes('izod')) },
  { id: 'low-creep', label: 'Low creep', test: (f) => f.ratings.creep >= 7 },
  { id: 'chemical', label: 'Chemical proof', test: (f) => f.ratings.chemical >= 8 },
  { id: 'low-friction', label: 'Low friction', test: (f) => f.id === 'pom' || f.family === 'polyamide' || !!f.traits?.includes('low-friction') },
  { id: 'light', label: 'Lightweight', test: (f) => f.env.density != null && f.env.density < 1.05 },
];

/** Properties people look for as needs. The rail lists them there instead of under Printing & properties. */
export const NEED_PROPS = ['flex', 'esd', 'fr'];

export const DEFAULT_FILTERS: Filters = { query: '', families: [], maxCost: ANY_COST, minHdt: 0, minUv: 1, tags: [], props: [], availability: [] };

const hayCache = new Map<string, string>();
/** Everything a person might type for this material, including named variants and their makers. */
function haystack(f: Filament) {
  let h = hayCache.get(f.id);
  if (!h) {
    h = [f.name, f.chemicalName, f.family, FAMILIES[f.family].label, f.code, f.summary, f.shore ?? '', ...f.bestUseCases, ...(f.aliases ?? []),
      ...(f.sources ?? []).map((s) => `${s.by} ${s.product}`), ...(f.variants ?? []).map((v) => `${v.name} ${v.maker ?? ''} ${v.note ?? ''}`)].join(' ').toLowerCase();
    hayCache.set(f.id, h);
  }
  return h;
}

/** The named variant a query is really after, when the material's own name does not explain the match. */
export function matchedVariant(f: Filament, query: string): Variant | undefined {
  const ws = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!ws.length || !f.variants) return;
  const own = [f.name, ...(f.aliases ?? [])].join(' ').toLowerCase();
  if (ws.every((w) => own.includes(w))) return;
  return f.variants.find((v) => { const h = `${v.name} ${v.maker ?? ''}`.toLowerCase(); return ws.every((w) => h.includes(w)); });
}

export function matches(f: Filament, x: Filters): boolean {
  if (x.families.length && !x.families.includes(f.family)) return false;
  if (x.availability.length && !x.availability.includes(availabilityOf(f))) return false;
  if (x.maxCost < ANY_COST && (!f.env.cost || f.env.cost[0] > x.maxCost)) return false;
  if (x.minHdt > 0 && (f.thermal.hdt?.[1] ?? -Infinity) < x.minHdt) return false;
  if (f.ratings.uv < x.minUv) return false;
  for (const t of x.tags) if (!TAGS.find((d) => d.id === t)!.test(f)) return false;
  for (const p of x.props) {
    const icon = PRINT_ICONS.find((i) => i.id === p.id);
    if (icon && icon.test(f) === !!p.not) return false;
  }
  const q = x.query.trim().toLowerCase();
  if (q) {
    const hay = haystack(f);
    if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

/** Properties whose name or keywords start with a word of the query, for search suggestions. */
export function propSuggestions(query: string) {
  const ws = query.trim().toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
  if (!ws.length) return [];
  return PRINT_ICONS.filter((i) => {
    const hay = `${i.word} ${i.keywords}`.toLowerCase().split(/[\s-]+/);
    return ws.every((w) => hay.some((h) => h.startsWith(w)));
  });
}

/** Off → required → excluded → off. */
export function cycleProp(props: PropFilter[], id: string): PropFilter[] {
  const cur = props.find((p) => p.id === id);
  if (!cur) return [...props, { id }];
  if (!cur.not) return props.map((p) => (p.id === id ? { id, not: true } : p));
  return props.filter((p) => p.id !== id);
}

const list = (q: URLSearchParams, k: string) => (q.get(k) ?? '').split(',').filter(Boolean);

/** Filters as short URL parameters; only what differs from the default is written. */
export function filtersToParams(x: Filters, q: URLSearchParams) {
  if (x.query.trim()) q.set('q', x.query.trim());
  if (x.families.length) q.set('f', x.families.join(','));
  if (x.availability.length) q.set('a', x.availability.join(','));
  if (x.tags.length) q.set('t', x.tags.join(','));
  if (x.props.length) q.set('p', x.props.map((p) => (p.not ? '-' : '') + p.id).join(','));
  if (x.maxCost < ANY_COST) q.set('cost', String(x.maxCost));
  if (x.minHdt > 0) q.set('hdt', String(x.minHdt));
}

/** Reads the same parameters back. Anything unknown is dropped. */
export function filtersFromParams(q: URLSearchParams): Filters {
  const num = (k: string, fallback: number) => { const n = Number(q.get(k)); return q.get(k) && Number.isFinite(n) && n > 0 ? n : fallback; };
  return {
    ...DEFAULT_FILTERS,
    query: q.get('q') ?? '',
    families: list(q, 'f').filter((k): k is Family => k in FAMILIES),
    availability: list(q, 'a').filter((k): k is Availability => k in AVAILABILITY),
    tags: TAGS.map((t) => t.id).filter((id) => list(q, 't').includes(id)),
    props: list(q, 'p').map((s) => (s.startsWith('-') ? { id: s.slice(1), not: true } : { id: s })).filter((p) => PRINT_ICONS.some((i) => i.id === p.id)),
    maxCost: Math.min(num('cost', ANY_COST), ANY_COST),
    minHdt: num('hdt', 0),
  };
}

export interface ActiveFilter { label: string; without: Filters }
/** Each filter in use, with the filters that remain once it is dropped. */
export function activeFilters(x: Filters): ActiveFilter[] {
  const word = (id: string) => PRINT_ICONS.find((i) => i.id === id)?.word ?? id;
  return [
    ...(x.query.trim() ? [{ label: `“${x.query.trim()}”`, without: { ...x, query: '' } }] : []),
    ...(x.families.length ? [{ label: x.families.length === 1 ? FAMILIES[x.families[0]].label : `${x.families.length} families`, without: { ...x, families: [] } }] : []),
    ...(x.availability.length ? [{ label: x.availability.map((k) => AVAILABILITY[k].label).join(' or '), without: { ...x, availability: [] } }] : []),
    ...x.tags.map((id) => ({ label: TAGS.find((t) => t.id === id)!.label, without: { ...x, tags: x.tags.filter((t) => t !== id) } })),
    ...x.props.map((p) => ({ label: p.not ? `No ${word(p.id).toLowerCase()}` : word(p.id), without: { ...x, props: x.props.filter((q) => q.id !== p.id) } })),
    ...(x.minHdt > 0 ? [{ label: `Survives ${x.minHdt} °C`, without: { ...x, minHdt: 0 } }] : []),
    ...(x.maxCost < ANY_COST ? [{ label: `Up to $${x.maxCost}/kg`, without: { ...x, maxCost: ANY_COST } }] : []),
  ];
}
