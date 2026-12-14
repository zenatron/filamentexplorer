import { Fragment } from 'react';

/** Renders symbols that need markup, e.g. "Tg" → T with subscript g. */
export function Rich({ children }: { children: string }) {
  const parts = children.split(/\b(Tg)\b/);
  if (parts.length === 1) return <>{children}</>;
  return <>{parts.map((p, i) => (p === 'Tg' ? <Fragment key={i}>T<sub>g</sub></Fragment> : p))}</>;
}
