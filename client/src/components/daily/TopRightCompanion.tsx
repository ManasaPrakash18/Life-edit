import React from 'react';
import { Link } from 'react-router-dom';
import { Coins, Sparkles } from 'lucide-react';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { COMPANION_DECORS, useLifeWorldStore } from '../../stores/useLifeWorldStore';
import { playPaperClick } from '../../lib/uiSounds';
import { Badge, Button } from '../ui';

/**
 * Persistent calm virtual growth companion shown in the top-right corner on EVERY page.
 * Never wilts, never dies — grows gently with real XP & unlocks cozy details.
 */
export function TopRightCompanion() {
  const xpEvents = useLifeEditStore((s) => s.xpEvents);
  const coins = useLifeWorldStore((s) => s.coins);
  const lifetimeCoins = useLifeWorldStore((s) => s.lifetimeCoins);

  const [open, setOpen] = React.useState(false);
  const wrapRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const totalXp = React.useMemo(
    () => xpEvents.reduce((sum, e) => sum + e.amount, 0),
    [xpEvents],
  );

  const stage =
    totalXp >= 600
      ? { level: 5, name: 'Sunlit Sanctuary', stemH: 20 }
      : totalXp >= 350
        ? { level: 4, name: 'Cozy Bloom', stemH: 18 }
        : totalXp >= 180
          ? { level: 3, name: 'Little Bud', stemH: 15 }
          : totalXp >= 60
            ? { level: 2, name: 'Fresh Sprout', stemH: 12 }
            : { level: 1, name: 'Warm Seed', stemH: 8 };

  const unlockedDecors = COMPANION_DECORS.filter((d) => lifetimeCoins >= d.unlockCoins);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          playPaperClick();
          setOpen((v) => !v);
        }}
        className="nb-btn h-9 pl-2 pr-2.5 rounded-xl tone-mint inline-flex items-center gap-1.5 cursor-pointer"
        title={`Your companion: ${stage.name} (${totalXp} XP · ${coins} Coins)`}
        aria-label={`Virtual growth companion: ${stage.name}`}
      >
        {/* Mini living SVG sprout inside a ceramic pot */}
        <svg viewBox="0 0 36 36" className="w-6 h-6 shrink-0" aria-hidden="true">
          {/* Pot */}
          <path d="M11 23 L25 23 L23 32 L13 32 Z" fill="#D9826C" stroke="#332E29" strokeWidth="1.8" />
          {/* Stem */}
          <line
            x1="18"
            y1="23"
            x2="18"
            y2={23 - stage.stemH}
            stroke="#2E6B4E"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {stage.level >= 2 && (
            <ellipse
              cx="13.5"
              cy="17"
              rx="4.5"
              ry="2.6"
              transform="rotate(-24 13.5 17)"
              fill="#4E9472"
              stroke="#332E29"
              strokeWidth="1.4"
            />
          )}
          {stage.level >= 3 && (
            <ellipse
              cx="22.8"
              cy="14"
              rx="4.8"
              ry="2.7"
              transform="rotate(24 22.8 14)"
              fill="#6BB38F"
              stroke="#332E29"
              strokeWidth="1.4"
            />
          )}
          {stage.level >= 4 && (
            <circle cx="18" cy={23 - stage.stemH} r="4.2" fill="#F4D8DC" stroke="#332E29" strokeWidth="1.4" />
          )}
          {stage.level >= 5 && (
            <circle cx="18" cy={23 - stage.stemH} r="1.8" fill="#E8B86D" />
          )}
          {stage.level === 1 && (
            <circle cx="18" cy="15" r="2.8" fill="#4E9472" stroke="#332E29" strokeWidth="1.3" />
          )}
        </svg>
        <span className="hidden sm:inline text-[11px] font-extrabold tabular-nums">
          Lv.{stage.level}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] z-40 rounded-2xl border-2 border-[var(--ink)] tone-mint shadow-[var(--shadow-md)] p-4 space-y-3 animate-pop-in">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Badge tone="cream">Stage {stage.level} · Never Wilts</Badge>
              <h3 className="text-sm font-extrabold mt-1.5">{stage.name}</h3>
            </div>
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
          </div>

          <div className="rounded-xl border border-[var(--ink)]/40 bg-[var(--bg-surface)]/80 px-3 py-2 text-xs space-y-1">
            <div className="flex justify-between font-bold">
              <span>Total XP</span>
              <span className="tabular-nums">{totalXp}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span className="inline-flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" /> Coins
              </span>
              <span className="tabular-nums">{coins}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Room Decors</span>
              <span className="tabular-nums">
                {unlockedDecors.length}/{COMPANION_DECORS.length}
              </span>
            </div>
          </div>

          <Link to="/world" onClick={() => setOpen(false)} className="block">
            <Button size="sm" className="w-full">
              Open Achievements &amp; Companion
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
