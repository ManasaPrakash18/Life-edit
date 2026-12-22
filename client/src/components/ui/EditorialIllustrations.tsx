import React from 'react';

/**
 * Hand-crafted flat Retro-Editorial SVG stickers with calm charcoal ink outlines.
 * Zero purple, zero harsh yellow, zero gradients.
 */

export function HeroEditorialSticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 120" fill="none" className={className} aria-hidden="true">
      {/* Backing starburst — soft oat linen */}
      <path
        d="M70 8L79 31L103 24L92 46L114 58L90 66L97 90L74 79L65 103L56 79L33 88L41 65L18 55L40 45L31 22L55 31L70 8Z"
        fill="#E9E4DA"
        stroke="#2C3035"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Retro open notebook */}
      <rect
        x="34"
        y="40"
        width="72"
        height="50"
        rx="10"
        fill="#FCFCFA"
        stroke="#2C3035"
        strokeWidth="2.8"
      />
      <rect x="44" y="52" width="22" height="5" rx="2.5" fill="#1E6B68" />
      <rect x="44" y="63" width="46" height="5" rx="2.5" fill="#F2DFE2" stroke="#2C3035" strokeWidth="1.5" />
      <rect x="44" y="74" width="34" height="5" rx="2.5" fill="#DBECE0" stroke="#2C3035" strokeWidth="1.5" />
      {/* Calm smiling stamp — muted dusty rose */}
      <circle cx="98" cy="34" r="16" fill="#F2DFE2" stroke="#2C3035" strokeWidth="2.8" />
      <circle cx="93" cy="31" r="2" fill="#2C3035" />
      <circle cx="103" cy="31" r="2" fill="#2C3035" />
      <path d="M92 38C95 42 101 42 104 38" stroke="#2C3035" strokeWidth="2.3" strokeLinecap="round" />
      {/* Soft sage sparkle */}
      <path
        d="M24 22L27 30L35 33L27 36L24 44L21 36L13 33L21 30L24 22Z"
        fill="#DBECE0"
        stroke="#2C3035"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FocusVinylSticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="40" fill="#D9EBE8" stroke="#2C3035" strokeWidth="2.8" />
      <circle cx="48" cy="48" r="28" fill="#2C3035" />
      <circle cx="48" cy="48" r="20" fill="#2C3035" stroke="#F3E2D3" strokeWidth="2" strokeDasharray="6 6" />
      <circle cx="48" cy="48" r="12" fill="#F2DFE2" stroke="#2C3035" strokeWidth="2.4" />
      <circle cx="48" cy="48" r="3.5" fill="#2C3035" />
      <path d="M18 32L21 25L28 22L21 19L18 12L15 19L8 22L15 25L18 32Z" fill="#DBECE0" stroke="#2C3035" strokeWidth="2" />
    </svg>
  );
}

export function AiCompanionSticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <rect x="16" y="24" width="64" height="52" rx="16" fill="#DBE7F0" stroke="#2C3035" strokeWidth="2.8" />
      <line x1="48" y1="10" x2="48" y2="24" stroke="#2C3035" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="48" cy="10" r="6" fill="#E9E4DA" stroke="#2C3035" strokeWidth="2.4" />
      <circle cx="35" cy="46" r="4.5" fill="#2C3035" />
      <circle cx="61" cy="46" r="4.5" fill="#2C3035" />
      <path d="M36 60C41 66 55 66 60 60" stroke="#2C3035" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="8" y="40" width="8" height="20" rx="4" fill="#F2DFE2" stroke="#2C3035" strokeWidth="2.3" />
      <rect x="80" y="40" width="8" height="20" rx="4" fill="#DBECE0" stroke="#2C3035" strokeWidth="2.3" />
    </svg>
  );
}

export function TrophyRibbonSticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <path d="M34 56L26 88L48 76L70 88L62 56" fill="#F2DFE2" stroke="#2C3035" strokeWidth="2.8" strokeLinejoin="round" />
      <circle cx="48" cy="40" r="26" fill="#E9E4DA" stroke="#2C3035" strokeWidth="2.8" />
      <path
        d="M48 22L53.2 33.4L65.7 34.8L56.4 43.3L58.9 55.6L48 49.4L37.1 55.6L39.6 43.3L30.3 34.8L42.8 33.4L48 22Z"
        fill="#1E6B68"
        stroke="#2C3035"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EditorialSunBadge({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="14" fill="#E9E4DA" stroke="#2C3035" strokeWidth="2.4" />
      <line x1="24" y1="3" x2="24" y2="8" stroke="#2C3035" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="24" y1="40" x2="24" y2="45" stroke="#2C3035" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="3" y1="24" x2="8" y2="24" stroke="#2C3035" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="40" y1="24" x2="45" y2="24" stroke="#2C3035" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="9" y1="9" x2="12.5" y2="12.5" stroke="#2C3035" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="35.5" y1="35.5" x2="39" y2="39" stroke="#2C3035" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function ScrapbookPassportSticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 108" fill="none" className={className} aria-hidden="true">
      {/* Tilted polaroid frame behind */}
      <g transform="rotate(-7 38 56)">
        <rect x="12" y="20" width="56" height="66" rx="6" fill="#FCFCFA" stroke="#332E29" strokeWidth="2.6" />
        <rect x="18" y="26" width="44" height="40" rx="3" fill="#D8E3EA" stroke="#332E29" strokeWidth="1.8" />
        <circle cx="48" cy="39" r="6" fill="#E5DCC9" stroke="#332E29" strokeWidth="1.6" />
        <path d="M18 58L32 45L44 55L54 47L62 58V66H18V58Z" fill="#D8E7D9" stroke="#332E29" strokeWidth="1.6" strokeLinejoin="round" />
      </g>
      {/* Masking tape strip */}
      <rect x="28" y="13" width="24" height="10" rx="2" fill="#EDDCC9" stroke="#332E29" strokeWidth="1.8" transform="rotate(-4 40 18)" />
      {/* Travel passport stamp card */}
      <g transform="rotate(6 88 58)">
        <rect x="60" y="24" width="56" height="68" rx="8" fill="#1E6B68" stroke="#332E29" strokeWidth="2.6" />
        <circle cx="88" cy="54" r="14" fill="none" stroke="#F7F3EA" strokeWidth="2.2" />
        <ellipse cx="88" cy="54" rx="6" ry="14" fill="none" stroke="#F7F3EA" strokeWidth="1.8" />
        <line x1="74" y1="54" x2="102" y2="54" stroke="#F7F3EA" strokeWidth="1.8" />
        <rect x="73" y="75" width="30" height="4" rx="2" fill="#E5DCC9" />
      </g>
      {/* Cute dusty-rose heart stamp */}
      <circle cx="106" cy="24" r="13" fill="#EEDAD9" stroke="#332E29" strokeWidth="2.4" />
      <path
        d="M106 29.5L100.8 24.7C98.8 22.8 98.9 19.6 101.2 18.2C102.9 17.2 104.9 17.8 106 19.2C107.1 17.8 109.1 17.2 110.8 18.2C113.1 19.6 113.2 22.8 111.2 24.7L106 29.5Z"
        fill="#BD6468"
        stroke="#332E29"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function HomeWorkoutSticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 108" fill="none" className={className} aria-hidden="true">
      {/* Rolled yoga mat */}
      <rect x="14" y="54" width="84" height="28" rx="14" fill="#D8E7D9" stroke="#332E29" strokeWidth="2.8" />
      <ellipse cx="94" cy="68" rx="10" ry="14" fill="#448A56" stroke="#332E29" strokeWidth="2.8" />
      <ellipse cx="94" cy="68" rx="4" ry="6" fill="#D8E7D9" stroke="#332E29" strokeWidth="2" />
      {/* Carry strap */}
      <rect x="44" y="52" width="12" height="32" rx="4" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.2" />
      {/* Water bottle */}
      <rect x="26" y="16" width="22" height="36" rx="7" fill="#D8E3EA" stroke="#332E29" strokeWidth="2.6" />
      <rect x="31" y="9" width="12" height="8" rx="3" fill="#1E6B68" stroke="#332E29" strokeWidth="2.2" />
      <line x1="30" y1="30" x2="44" y2="30" stroke="#477FA3" strokeWidth="2.4" strokeLinecap="round" />
      {/* Sparkle energy stamp */}
      <path
        d="M96 14L100 24L110 28L100 32L96 42L92 32L82 28L92 24L96 14Z"
        fill="#EDDCC9"
        stroke="#332E29"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FunActivitySticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <rect x="16" y="20" width="64" height="58" rx="14" fill="#EEDAD9" stroke="#332E29" strokeWidth="2.8" />
      <circle cx="48" cy="49" r="18" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.6" />
      <path d="M48 31V67M30 49H66M36 37L60 61M60 37L36 61" stroke="#332E29" strokeWidth="1.6" />
      <path d="M76 10L79 18L87 21L79 24L76 32L73 24L65 21L73 18L76 10Z" fill="#D8E7D9" stroke="#332E29" strokeWidth="2" />
    </svg>
  );
}

export function PlanningMapSticker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <path d="M12 24L36 16L60 24L84 16V72L60 80L36 72L12 80V24Z" fill="#E5DCC9" stroke="#332E29" strokeWidth="2.8" strokeLinejoin="round" />
      <line x1="36" y1="16" x2="36" y2="72" stroke="#332E29" strokeWidth="2" strokeDasharray="4 4" />
      <line x1="60" y1="24" x2="60" y2="80" stroke="#332E29" strokeWidth="2" strokeDasharray="4 4" />
      <path d="M26 52C36 42 46 60 68 38" stroke="#1E6B68" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 5" />
      <circle cx="26" cy="52" r="5" fill="#C47645" stroke="#332E29" strokeWidth="2" />
      <circle cx="68" cy="38" r="7" fill="#BD6468" stroke="#332E29" strokeWidth="2.2" />
    </svg>
  );
}

export type MoodFaceType = 'energized' | 'calm' | 'steady' | 'tired' | 'overwhelmed';

export function MoodStickerFace({ mood, className = 'w-8 h-8' }: { mood: MoodFaceType; className?: string }) {
  const fills: Record<MoodFaceType, string> = {
    energized: '#D8E7D9',
    calm: '#D9E8E4',
    steady: '#D8E3EA',
    tired: '#EDDCC9',
    overwhelmed: '#EEDAD9',
  };
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill={fills[mood]} stroke="#332E29" strokeWidth="2.4" />
      {mood === 'energized' && (
        <>
          <circle cx="17" cy="20" r="2.6" fill="#332E29" />
          <circle cx="31" cy="20" r="2.6" fill="#332E29" />
          <path d="M15 28C18 35 30 35 33 28" stroke="#332E29" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {mood === 'calm' && (
        <>
          <path d="M14 21C16 19 19 19 21 21" stroke="#332E29" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M27 21C29 19 32 19 34 21" stroke="#332E29" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M17 30C20 33 28 33 31 30" stroke="#332E29" strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}
      {mood === 'steady' && (
        <>
          <circle cx="17" cy="21" r="2.2" fill="#332E29" />
          <circle cx="31" cy="21" r="2.2" fill="#332E29" />
          <line x1="17" y1="30" x2="31" y2="30" stroke="#332E29" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {mood === 'tired' && (
        <>
          <line x1="14" y1="21" x2="20" y2="21" stroke="#332E29" strokeWidth="2.3" strokeLinecap="round" />
          <line x1="28" y1="21" x2="34" y2="21" stroke="#332E29" strokeWidth="2.3" strokeLinecap="round" />
          <ellipse cx="24" cy="31" rx="4" ry="3" fill="#332E29" />
        </>
      )}
      {mood === 'overwhelmed' && (
        <>
          <circle cx="17" cy="20" r="2.2" fill="#332E29" />
          <circle cx="31" cy="20" r="2.2" fill="#332E29" />
          <path d="M15 31C18 28 21 34 24 31C27 28 30 34 33 31" stroke="#332E29" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
