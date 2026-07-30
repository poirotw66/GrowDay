import React, { memo, useMemo } from 'react';
import { prefersReducedMotion } from '../utils/motion';

interface Props {
  /** Accent colour of the moment — usually the habit's stamp colour. */
  accent?: string;
  /** 'stamp' is the everyday check-in burst; 'milestone' is bigger and slower. */
  intensity?: 'stamp' | 'milestone';
}

interface Piece {
  id: number;
  x: string;
  y: string;
  rotate: string;
  scale: number;
  duration: string;
  delay: string;
  color: string;
  size: number;
  round: boolean;
}

const BASE_COLORS = ['#14B8A6', '#F97316', '#FBBF24', '#38BDF8', '#A78BFA', '#34D399'];

/**
 * Deterministic hash in [0, 1). Keeps the burst varied per particle while
 * staying a pure function of its inputs, so rendering has no side effects.
 */
function noise(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Deterministic-per-mount confetti burst from the centre of the viewport.
 * Purely decorative: pointer-events-none, aria-hidden, and it renders nothing
 * at all when the user prefers reduced motion.
 */
const Celebration: React.FC<Props> = memo(function Celebration({ accent, intensity = 'stamp' }) {
  const reduced = prefersReducedMotion();

  const pieces = useMemo<Piece[]>(() => {
    if (reduced) return [];
    const count = intensity === 'milestone' ? 64 : 34;
    const spread = intensity === 'milestone' ? 320 : 210;
    const palette = accent ? [accent, ...BASE_COLORS] : BASE_COLORS;

    return Array.from({ length: count }, (_, id) => {
      // Bias upward so the burst rises before gravity takes over.
      const angle = (Math.PI * 2 * id) / count + noise(id, 1) * 0.35;
      const distance = spread * (0.45 + noise(id, 2) * 0.55);
      return {
        id,
        x: `${Math.cos(angle) * distance}px`,
        y: `${Math.sin(angle) * distance - spread * 0.35}px`,
        rotate: `${Math.round((noise(id, 3) - 0.5) * 900)}deg`,
        scale: 0.6 + noise(id, 4) * 0.8,
        duration: `${1.1 + noise(id, 5) * 0.8}s`,
        delay: `${Math.round(noise(id, 6) * 140)}ms`,
        color: palette[id % palette.length],
        size: noise(id, 7) > 0.5 ? 10 : 7,
        round: noise(id, 8) > 0.55,
      };
    });
  }, [accent, intensity, reduced]);

  if (reduced) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
      aria-hidden
    >
      <div className="relative">
        <div
          className="gd-shockwave absolute -inset-16 rounded-full border-2"
          style={{ borderColor: accent ?? '#14B8A6' }}
        />
        {pieces.map((p) => (
          <span
            key={p.id}
            className="gd-confetti-piece"
            style={{
              width: p.size,
              height: p.round ? p.size : p.size * 1.9,
              backgroundColor: p.color,
              borderRadius: p.round ? '9999px' : '2px',
              ['--p-x' as string]: p.x,
              ['--p-y' as string]: p.y,
              ['--p-r' as string]: p.rotate,
              ['--p-s' as string]: p.scale,
              ['--p-d' as string]: p.duration,
              ['--p-delay' as string]: p.delay,
            }}
          />
        ))}
      </div>
    </div>
  );
});

export default Celebration;
