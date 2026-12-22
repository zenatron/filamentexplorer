import type { ComponentProps } from 'react';

/** A native select whose arrow is a spool paying out filament. It unspools a little on hover and further while open. */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <span className={`sel ${className ?? ''}`}>
      <select {...props} />
      <svg className="spool" viewBox="0 0 18 18" width="18" height="18" aria-hidden>
        <circle cx="7" cy="7" r="5.25" />
        <path className="spool-winding" d="M7 4.4a2.6 2.6 0 1 0 2.6 2.6" />
        <path className="spool-strand" d="M12.25 7v9.25" />
        <path className="spool-tip" d="M9.5 13.75l2.75 2.75 2.75-2.75" />
      </svg>
    </span>
  );
}
