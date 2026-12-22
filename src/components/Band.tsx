import type { Filament } from '../data/types';
import { type Axis, fmt, isMissing, nullText, position } from '../lib/scales';

/**
 * The signature mark: a material's property as a range on a shared scale,
 * with a tick at the typical value. Family color comes from --fam on an ancestor.
 */
export function Band({ axis, f, showValue = true, compact = false }: { axis: Axis; f: Filament; showValue?: boolean; compact?: boolean }) {
  const r = axis.get(f);
  const missing = isMissing(axis, f);
  const nullMax = !r && !missing && axis.nullAs === 'max';
  const label = r
    ? `${axis.label} ${fmt(axis, r[1])} ${axis.unit}, range ${fmt(axis, r[0])} to ${fmt(axis, r[2])}`
    : `${axis.label}: ${nullText(axis, f)}`;
  const lo = r ? position(axis, r[0]) : nullMax ? 0.86 : 0;
  const hi = r ? position(axis, r[2]) : nullMax ? 1 : 0;
  const typ = r ? position(axis, r[1]) : 1;
  // Runs off the top of the shared scale (sintered metals): fade the end instead of pretending it stops there.
  const over = !!r && r[2] > axis.domain[1];
  return (
    <div className="band" data-compact={compact || undefined} data-missing={missing || undefined} role="img" aria-label={label}>
      {showValue && (
        <span className="band-value">
          {r ? fmt(axis, r[1]) : <span className="band-null">{nullText(axis, f)}</span>}
          {r && <span className="band-unit">{axis.unit}</span>}
        </span>
      )}
      <span className="band-track">
        {(r || nullMax) && (
          <>
            <span className="band-fill" data-open={nullMax || over || undefined} style={{ left: `${lo * 100}%`, width: `${Math.max(hi - lo, 0.012) * 100}%` }} />
            {r && !(over && typ >= 1) && <span className="band-tick" style={{ left: `${typ * 100}%` }} />}
          </>
        )}
      </span>
    </div>
  );
}
