import { DEFAULT_FILTERS, activeFilters, type Filters } from '../lib/filters';

/** No results: name the filters that are in the way, and offer to drop just one of them. */
export function EmptyState({ filters, count, hidden, onChange, onShowBlocked }: {
  filters: Filters;
  /** How many materials a set of filters would show. */
  count: (x: Filters) => number;
  /** Matches hidden only because the printer can’t reach them. */
  hidden: number;
  onChange: (x: Filters) => void;
  onShowBlocked: () => void;
}) {
  const active = activeFilters(filters);
  const fixes = active.map((a) => ({ ...a, n: count(a.without) })).filter((a) => a.n > 0).sort((a, b) => b.n - a.n).slice(0, 4);
  const drops = active.length > 1 ? fixes : []; // with one filter, Clear does the same
  const any = hidden > 0 || drops.length > 0;
  return (
    <div className="empty" role="status">
      <p><b>Nothing matches{active.length > 1 ? ' all of these filters' : ''}.</b></p>
      {any && <p className="empty-lead">Any one of these brings results back:</p>}
      {any && (
        <div className="empty-fixes">
          {hidden > 0 && <button className="btn" onClick={onShowBlocked}>Show what your printer can’t reach <span className="tag-n">{hidden}</span></button>}
          {drops.map((a) => <button key={a.label} className="btn" onClick={() => onChange(a.without)}>Drop {a.label} <span className="tag-n">{a.n}</span></button>)}
        </div>
      )}
      <button className="reset" onClick={() => onChange(DEFAULT_FILTERS)}>Clear {active.length > 1 ? 'all filters' : 'filters'}</button>
    </div>
  );
}
