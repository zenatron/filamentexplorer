import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useModal } from '../lib/modal';

const isPick = () => !!(history.state as { pick?: boolean } | null)?.pick;

/** A picker in a panel from the bottom of the screen, for phones. Back closes it, like the filter panel. */
export function BottomSheet({ title, onClose, children, foot }: { title: string; onClose: () => void; children: ReactNode; foot?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useModal(ref, onClose);
  useEffect(() => {
    history.pushState({ ...history.state, pick: true }, '', location.href);
    const pop = () => { if (!isPick()) close.current(); };
    addEventListener('popstate', pop);
    return () => { removeEventListener('popstate', pop); if (isPick()) history.back(); };
  }, []);
  return createPortal(
    <>
      <div className="scrim" onClick={onClose} />
      <div className="fpanel pick-sheet" role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <div className="fpanel-bar"><b>{title}</b><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        {children}
        {foot && <div className="fpanel-foot">{foot}</div>}
      </div>
    </>, document.body);
}
