import React from 'react';
import { BatteryLow, Compass, Feather, Focus, RotateCcw, Sparkles } from 'lucide-react';
import { APP_MODES, type AppMode } from '@life-edit/shared';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { cn } from '../../lib/utils';

const MODE_ICON: Record<AppMode, React.ComponentType<{ className?: string }>> = {
  standard: Sparkles,
  low_energy: BatteryLow,
  overwhelm: Feather,
  restart: RotateCcw,
  focus: Focus,
  planning: Compass,
};

export function ModeSwitcher({ compact = false }: { compact?: boolean }) {
  const appMode = useLifeEditStore((s) => s.appMode);
  const setAppMode = useLifeEditStore((s) => s.setAppMode);

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 overflow-x-auto soft-scrollbar pb-1',
        compact && 'flex-wrap',
      )}
      role="tablist"
      aria-label="Life Edit energy and focus modes"
    >
      {APP_MODES.map((mode) => {
        const Icon = MODE_ICON[mode.id];
        const active = appMode === mode.id;
        return (
          <button
            key={mode.id}
            role="tab"
            aria-selected={active}
            title={mode.description}
            onClick={() => setAppMode(mode.id)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer shrink-0',
              active
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-transparent shadow-[var(--shadow-xs)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]',
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{compact ? mode.shortLabel : mode.label}</span>
          </button>
        );
      })}
    </div>
  );
}
