import React from 'react';

export type FunIllustrationKey =
  | 'crochet'
  | 'dance'
  | 'doodle'
  | 'friend'
  | 'window'
  | 'reel'
  | 'music'
  | 'origami'
  | 'walk'
  | 'photo'
  | 'stretch'
  | 'story';

/**
 * Hand-crafted Retro-Editorial flat SVG illustrations for every fun activity.
 * Zero purple, zero gradients — warm espresso ink outlines & calm solid pastels.
 */
export function FunActivityIllustration({
  kind,
  className = 'w-28 h-28',
}: {
  kind: FunIllustrationKey;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 112 112" fill="none" className={className} aria-hidden="true">
      <rect
        x="8"
        y="8"
        width="96"
        height="96"
        rx="24"
        fill="#F7F3EA"
        stroke="#332E29"
        strokeWidth="3"
      />
      {kind === 'crochet' && (
        <>
          <circle cx="54" cy="60" r="24" fill="#EEDAD9" stroke="#332E29" strokeWidth="3" />
          <path d="M35 50C48 48 64 56 76 68" stroke="#332E29" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 62C46 58 60 66 72 78" stroke="#332E29" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M40 74C52 68 62 72 68 78" stroke="#332E29" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="28" y1="30" x2="84" y2="74" stroke="#1E6B68" strokeWidth="4" strokeLinecap="round" />
          <circle cx="28" cy="30" r="4" fill="#E5DCC9" stroke="#332E29" strokeWidth="2" />
          <path d="M74 68C86 78 90 66 82 54" stroke="#BD6468" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'dance' && (
        <>
          <circle cx="44" cy="66" r="10" fill="#EDDCC9" stroke="#332E29" strokeWidth="2.6" />
          <circle cx="72" cy="58" r="10" fill="#D8E7D9" stroke="#332E29" strokeWidth="2.6" />
          <path d="M54 66V30L82 22V58" stroke="#332E29" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M54 40L82 32" stroke="#1E6B68" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 30L27 38L35 41L27 44L24 52L21 44L13 41L21 38L24 30Z" fill="#EEDAD9" stroke="#332E29" strokeWidth="2" />
        </>
      )}
      {kind === 'doodle' && (
        <>
          <path d="M26 78C34 52 50 86 64 56C72 40 82 48 86 62" stroke="#C47645" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="34" y="28" width="44" height="14" rx="5" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.6" transform="rotate(-24 56 35)" />
          <path d="M28 52L34 42L40 50Z" fill="#EEDAD9" stroke="#332E29" strokeWidth="2.2" />
          <circle cx="78" cy="76" r="6" fill="#D8E7D9" stroke="#332E29" strokeWidth="2" />
        </>
      )}
      {kind === 'friend' && (
        <>
          <rect x="20" y="28" width="52" height="36" rx="14" fill="#D8E3EA" stroke="#332E29" strokeWidth="2.8" />
          <path d="M32 64L28 76L44 64" fill="#D8E3EA" stroke="#332E29" strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="44" y="48" width="48" height="30" rx="12" fill="#EEDAD9" stroke="#332E29" strokeWidth="2.8" />
          <circle cx="38" cy="46" r="3" fill="#332E29" />
          <circle cx="52" cy="46" r="3" fill="#332E29" />
          <path d="M58 63C63 69 73 69 78 63" stroke="#332E29" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'window' && (
        <>
          <rect x="24" y="22" width="64" height="68" rx="8" fill="#D8E3EA" stroke="#332E29" strokeWidth="3" />
          <circle cx="66" cy="42" r="10" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.4" />
          <path d="M30 62C34 54 46 54 50 62H30Z" fill="#FCFCFA" stroke="#332E29" strokeWidth="2" />
          <line x1="56" y1="22" x2="56" y2="90" stroke="#332E29" strokeWidth="2.8" />
          <line x1="24" y1="56" x2="88" y2="56" stroke="#332E29" strokeWidth="2.8" />
        </>
      )}
      {kind === 'reel' && (
        <>
          <rect x="22" y="34" width="68" height="50" rx="10" fill="#D9E8E4" stroke="#332E29" strokeWidth="3" />
          <rect x="22" y="24" width="68" height="16" rx="4" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.8" transform="rotate(-6 56 32)" />
          <path d="M50 50L70 61L50 72V50Z" fill="#1E6B68" stroke="#332E29" strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="34" y1="28" x2="42" y2="38" stroke="#332E29" strokeWidth="2.4" />
          <line x1="54" y1="26" x2="62" y2="36" stroke="#332E29" strokeWidth="2.4" />
        </>
      )}
      {kind === 'music' && (
        <>
          <circle cx="56" cy="58" r="28" fill="#332E29" />
          <circle cx="56" cy="58" r="20" fill="#332E29" stroke="#E5DCC9" strokeWidth="2" strokeDasharray="5 5" />
          <circle cx="56" cy="58" r="11" fill="#EEDAD9" stroke="#332E29" strokeWidth="2.5" />
          <circle cx="56" cy="58" r="3" fill="#332E29" />
          <path d="M26 24L29 31L36 34L29 37L26 44L23 37L16 34L23 31L26 24Z" fill="#D8E7D9" stroke="#332E29" strokeWidth="2" />
        </>
      )}
      {kind === 'origami' && (
        <>
          <path d="M20 62L56 30L92 62L74 82H38L20 62Z" fill="#D8E3EA" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M56 30V82" stroke="#332E29" strokeWidth="2.2" />
          <path d="M20 62H92" stroke="#332E29" strokeWidth="2.2" />
          <path d="M26 86C36 82 46 90 56 86C66 82 76 90 86 86" stroke="#477FA3" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {kind === 'walk' && (
        <>
          <path d="M22 66C24 48 44 48 54 58L82 62C88 64 90 72 84 76H24C20 76 20 70 22 66Z" fill="#D8E7D9" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
          <line x1="22" y1="70" x2="86" y2="70" stroke="#332E29" strokeWidth="2" />
          <line x1="48" y1="54" x2="54" y2="48" stroke="#332E29" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="56" y1="58" x2="62" y2="52" stroke="#332E29" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M30 34C40 24 62 24 72 34" stroke="#1E6B68" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 4" />
        </>
      )}
      {kind === 'photo' && (
        <>
          <rect x="20" y="34" width="72" height="50" rx="12" fill="#EDDCC9" stroke="#332E29" strokeWidth="3" />
          <rect x="34" y="24" width="22" height="12" rx="4" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.6" />
          <circle cx="56" cy="59" r="16" fill="#FCFCFA" stroke="#332E29" strokeWidth="2.8" />
          <circle cx="56" cy="59" r="9" fill="#1E6B68" stroke="#332E29" strokeWidth="2" />
          <circle cx="78" cy="46" r="4" fill="#BD6468" stroke="#332E29" strokeWidth="1.8" />
        </>
      )}
      {kind === 'stretch' && (
        <>
          <circle cx="56" cy="56" r="24" fill="#E5DCC9" stroke="#332E29" strokeWidth="3" />
          <path d="M56 18V26M56 86V94M18 56H26M86 56H94M30 30L35 35M77 77L82 82M82 30L77 35M35 77L30 82" stroke="#C47645" strokeWidth="3" strokeLinecap="round" />
          <circle cx="48" cy="53" r="2.6" fill="#332E29" />
          <circle cx="64" cy="53" r="2.6" fill="#332E29" />
          <path d="M47 63C51 68 61 68 65 63" stroke="#332E29" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'story' && (
        <>
          <path d="M22 32C34 26 48 28 56 36V82C48 74 34 72 22 78V32Z" fill="#D8E7D9" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M90 32C78 26 64 28 56 36V82C64 74 78 72 90 78V32Z" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
          <line x1="30" y1="46" x2="48" y2="44" stroke="#332E29" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="30" y1="56" x2="48" y2="54" stroke="#332E29" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="64" y1="44" x2="82" y2="46" stroke="#332E29" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="64" y1="54" x2="82" y2="56" stroke="#332E29" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Retro Alarm Clock SVG with a crisp circular loader lane that fills smoothly
 * as the timer progresses (0% → 100%), plus a live sweep hand.
 */
export function RetroClockIllustration({
  progressPct,
  running,
  className = 'w-40 h-40',
}: {
  progressPct: number;
  running: boolean;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, progressPct));
  const angle = clamped * 3.6;
  const loaderRadius = 47;
  const circumference = 2 * Math.PI * loaderRadius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <svg viewBox="0 0 132 132" fill="none" className={className} aria-hidden="true">
      {/* Alarm bells */}
      <path d="M22 30C24 15 41 11 49 21Z" fill="#EDDCC9" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M110 30C108 15 91 11 83 21Z" fill="#EDDCC9" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
      {/* Feet */}
      <line x1="40" y1="108" x2="30" y2="122" stroke="#332E29" strokeWidth="4" strokeLinecap="round" />
      <line x1="92" y1="108" x2="102" y2="122" stroke="#332E29" strokeWidth="4" strokeLinecap="round" />
      {/* Top button */}
      <rect x="60" y="9" width="12" height="10" rx="4" fill="#1E6B68" stroke="#332E29" strokeWidth="2.5" />

      {/* Outer Clock Case */}
      <circle cx="66" cy="68" r="52" fill="#F7F3EA" stroke="#332E29" strokeWidth="3.2" />

      {/* Circular Loader Lane (empty track) */}
      <circle
        cx="66"
        cy="68"
        r={loaderRadius}
        fill="none"
        stroke="#E5DCC9"
        strokeWidth="9"
      />
      {/* Circular Loader Fill (covers the lane smoothly as time passes!) */}
      <circle
        cx="66"
        cy="68"
        r={loaderRadius}
        fill="none"
        stroke="#1E6B68"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 66 68)"
        style={{ transition: running ? 'stroke-dashoffset 1s linear' : 'stroke-dashoffset 250ms ease' }}
      />
      {/* Crisp inner lane border */}
      <circle cx="66" cy="68" r="42" fill="#F7F3EA" stroke="#332E29" strokeWidth="2.4" />

      {/* Hour ticks */}
      {[0, 90, 180, 270].map((deg) => (
        <line
          key={deg}
          x1="66"
          y1="31"
          x2="66"
          y2="38"
          stroke="#332E29"
          strokeWidth="2.8"
          strokeLinecap="round"
          transform={`rotate(${deg} 66 68)`}
        />
      ))}
      {/* Sweep hand */}
      <g
        style={{
          transformOrigin: '66px 68px',
          transform: `rotate(${angle}deg)`,
          transition: running ? 'transform 1s linear' : 'transform 250ms ease',
        }}
      >
        <line x1="66" y1="68" x2="66" y2="39" stroke="#BD6468" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      {/* Hour hand */}
      <line x1="66" y1="68" x2="82" y2="76" stroke="#332E29" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="66" cy="68" r="4.8" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.2" />
    </svg>
  );
}

const SLICE_COLORS = [
  '#EEDAD9',
  '#D8E7D9',
  '#D8E3EA',
  '#EDDCC9',
  '#E5DCC9',
  '#D9E8E4',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/**
 * Interactive 12-slice Retro Spinning Wheel SVG!
 */
export function SpinWheelIllustration({
  labels,
  rotationDeg,
  spinning,
  className = 'w-60 h-60 sm:w-64 sm:h-64',
}: {
  labels: string[];
  rotationDeg: number;
  spinning: boolean;
  className?: string;
}) {
  const count = labels.length;
  const sliceAngle = 360 / count;
  const cx = 120;
  const cy = 120;
  const r = 104;

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Top crisp pointer arrow */}
      <svg
        viewBox="0 0 32 32"
        className="w-8 h-8 absolute -top-3 left-1/2 -translate-x-1/2 z-10"
        aria-hidden="true"
      >
        <path d="M16 30L4 6H28L16 30Z" fill="#1E6B68" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
      </svg>

      <svg
        viewBox="0 0 240 240"
        className={className}
        style={{
          transform: `rotate(${rotationDeg}deg)`,
          transition: spinning
            ? 'transform 3.1s cubic-bezier(0.17, 0.89, 0.22, 1)'
            : 'transform 200ms ease',
        }}
        role="img"
        aria-label="Fun break spinning wheel"
      >
        {labels.map((label, i) => {
          const start = i * sliceAngle;
          const end = start + sliceAngle;
          const p1 = polarToCartesian(cx, cy, r, start);
          const p2 = polarToCartesian(cx, cy, r, end);
          const pathData = `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 0 1 ${p2.x} ${p2.y} Z`;
          const midAngle = start + sliceAngle / 2;
          return (
            <g key={label + i}>
              <path d={pathData} fill={SLICE_COLORS[i % SLICE_COLORS.length]} stroke="#332E29" strokeWidth="2.4" />
              <text
                x={cx}
                y={cy - 68}
                fill="#26221E"
                fontSize="8.5"
                fontWeight="800"
                textAnchor="middle"
                transform={`rotate(${midAngle} ${cx} ${cy})`}
              >
                {label.slice(0, 8)}
              </text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r="18" fill="#1E6B68" stroke="#332E29" strokeWidth="3" />
        <circle cx={cx} cy={cy} r="7" fill="#F7F3EA" stroke="#332E29" strokeWidth="2" />
      </svg>
    </div>
  );
}
