import React from 'react';
import { useLifeEditStore } from '../../stores/useLifeEditStore';

const COLORS = ['#1E6B68', '#C45E70', '#C97542', '#3F8C5B', '#4482AB', '#9A8C74'];

const PIECES = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2;
  const dist = 110 + (i % 4) * 42;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist - 60)}px`,
    rot: `${(i % 2 === 0 ? 1 : -1) * (180 + i * 18)}deg`,
    color: COLORS[i % COLORS.length],
    delay: `${(i % 5) * 28}ms`,
  };
});

export function CelebrationBurst() {
  const celebrationKey = useLifeEditStore((s) => s.celebrationKey);
  const [visibleKey, setVisibleKey] = React.useState(0);

  React.useEffect(() => {
    if (celebrationKey === 0) return;
    setVisibleKey(celebrationKey);
    const id = window.setTimeout(() => setVisibleKey(0), 1050);
    return () => window.clearTimeout(id);
  }, [celebrationKey]);

  if (visibleKey === 0) return null;

  return (
    <div aria-hidden="true" key={visibleKey}>
      {PIECES.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={
            {
              backgroundColor: p.color,
              animationDelay: p.delay,
              '--tx': p.tx,
              '--ty': p.ty,
              '--rot': p.rot,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
