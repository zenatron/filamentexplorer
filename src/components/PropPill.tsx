import { X } from 'lucide-react';
import { PRINT_ICONS, PrintGlyph } from './PrintIcons';

export type PropState = 'off' | 'has' | 'not';

/** A printing/material property as a filter pill: icon + word, in the property's own hue. */
export function PropPill({ id, state = 'off', onClick, onRemove, size = 'md' }: { id: string; state?: PropState; onClick: () => void; onRemove?: () => void; size?: 'sm' | 'md' }) {
  const icon = PRINT_ICONS.find((i) => i.id === id);
  if (!icon) return null;
  const label = state === 'has' ? `${icon.word}: only these. Click to exclude instead` : state === 'not' ? `${icon.word}: excluded. Click to clear` : `Filter: ${icon.word}`;
  return (
    <span className="ppill" data-pi={id} data-state={state} data-size={size}>
      <button className="ppill-main hz" data-pi={id} onClick={onClick} aria-label={label} title={state === 'off' ? icon.legend : label}>
        <PrintGlyph icon={icon} size={14} />
        {state === 'not' && <span className="ppill-not">No</span>}
        {icon.word}
      </button>
      {onRemove && <button className="ppill-x" onClick={onRemove} aria-label={`Remove ${icon.word} filter`}><X size={12} /></button>}
    </span>
  );
}
