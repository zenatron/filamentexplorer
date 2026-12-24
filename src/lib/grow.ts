import { startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';

const CHUNK = 24;
let backAt = -Infinity;
if (typeof window !== 'undefined') addEventListener('popstate', () => { backAt = performance.now(); });

/**
 * Draws a long list in steps: one screenful straight away, the rest while the browser is idle. Everything still
 * ends up on the page, so find-in-page works. `rest` goes on an empty element after the list and holds the height
 * of what is still to come, so the scrollbar doesn't jump. After Back it draws everything, to land where you were.
 */
export function useGrowing(total: number) {
  const [n, setN] = useState(() => (performance.now() - backAt < 1000 ? Infinity : CHUNK));
  const [last, setLast] = useState(total);
  if (total !== last) {
    setLast(total);
    if (total > last + CHUNK) setN(Math.max(CHUNK, last));
  }
  const list = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLDivElement>(null);
  const shown = Math.min(n, total);
  useEffect(() => {
    if (shown >= total) return;
    const more = () => startTransition(() => setN(shown + CHUNK));
    // Safari has no requestIdleCallback.
    if (typeof requestIdleCallback === 'function') { const id = requestIdleCallback(more, { timeout: 300 }); return () => cancelIdleCallback(id); }
    const t = setTimeout(more, 50);
    return () => clearTimeout(t);
  }, [shown, total]);
  useLayoutEffect(() => {
    if (rest.current) rest.current.style.height = shown < total && list.current ? `${Math.round((list.current.offsetHeight / shown) * (total - shown))}px` : '0';
  }, [shown, total]);
  return { shown, list, rest };
}
