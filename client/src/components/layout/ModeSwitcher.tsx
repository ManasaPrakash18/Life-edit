import React from 'react';
import { BatteryLow, ChevronDown, Compass, Feather, Focus, RotateCcw, Sparkles } from 'lucide-react';
import { APP_MODES, type AppMode } from '@life-edit/shared';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { playPaperClick } from '../../lib/uiSounds';
import { cn } from '../../lib/utils';

const MODE_ICON: Record<AppMode, React.ComponentType<{ className?: string }>> = {
  standard: Sparkles,
  low_energy: BatteryLow,
  overwhelm: Feather,
  restart: RotateCcw,
  focus: Focus,
  planning: Compass,
};

/**
 * Clean single "Mode ▾" pill — replaces the 6 sprawling header tabs so every page stays calm.
 */
export function ModeSwitcher({ compact = false }: { compact?: boolean }) {
  const appMode = useLifeEditStore((s) => s.appMode);
  const setAppMode = useLifeEditStore((s) => s.setAppMode);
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

  const activeMeta = APP_MODES.find((m) => m.id === appMode) ?? APP_MODES[0];
  const ActiveIcon = MODE_ICON[activeMeta.id];

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => {
          playPaperClick();
          setOpen((v) => !v);
        }}
        className={cn(
          'nb-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold cursor-pointer whitespace-nowrap',
          appMode === 'standard' ? 'tone-cream' : 'tone-lavender',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Choose energy or focus mode"
      >
        <ActiveIcon className="w-3.5 h-3.5" />
        <span>
          {compact ? activeMeta.shortLabel : `Mode: ${activeMeta.shortLabel}`}
        </span>
        <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 mt-2 w-72 max-w-[calc(100vw-2rem)] z-40 rounded-2xl border-2 border-[var(--ink)] bg-[var(--bg-elevated)] shadow-[var(--shadow-md)] p-2 space-y-1 animate-pop-in"
        >
          <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            Adapt today’s Dashboard
          </p>
          {APP_MODES.map((mode) => {
            const Icon = MODE_ICON[mode.id];
            const active = appMode === mode.id;
            return (
              <button
                key={mode.id}
                role="menuitem"
                type="button"
                onClick={() => {
                  playPaperClick();
                  setAppMode(mode.id);
                  setOpen(false);
                }}
                className={cn(
                  'w-full flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition cursor-pointer border-[1.5px]',
                  active
                    ? 'tone-lavender border-[var(--ink)]'
                    : 'border-transparent hover:bg-[var(--bg-surface-muted)]',
                )}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold leading-tight">{mode.label}</p>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                    {mode.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
