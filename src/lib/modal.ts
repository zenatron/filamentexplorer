import { useEffect, type RefObject } from 'react';

/**
 * Makes an element behave as a modal: everything beside it is inert, the page behind stops scrolling,
 * Escape closes it, and focus returns to whatever opened it. Not a native <dialog>, because its top
 * layer would cover the info tips, which render on <body>.
 */
export function useModal(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const opener = document.activeElement as HTMLElement | null;
    const rest = [...(el.parentElement?.children ?? [])].filter((x): x is HTMLElement => x instanceof HTMLElement && x !== el && !x.inert && !x.classList.contains('scrim'));
    rest.forEach((x) => { x.inert = true; });
    const root = document.documentElement;
    // Hiding the scrollbar widens the page; pad by exactly that much so nothing shifts.
    const before = root.clientWidth;
    root.style.overflow = 'hidden';
    const gap = root.clientWidth - before;
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    el.focus({ preventScroll: true });
    return () => {
      rest.forEach((x) => { x.inert = false; });
      root.style.overflow = '';
      document.body.style.paddingRight = '';
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    // The first Escape only closes an open info tip.
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.info-pop')) onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
}
