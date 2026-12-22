import React from 'react';
import { X } from 'lucide-react';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { cn } from '../../lib/utils';

export function ToastStack() {
  const toasts = useLifeEditStore((s) => s.toasts);
  const dismissToast = useLifeEditStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-24 md:bottom-6 right-4 z-[60] flex flex-col gap-2 max-w-xs w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 shadow-[var(--shadow-md)] text-xs font-semibold',
            `tone-${toast.tone ?? 'lavender'}`,
          )}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => dismissToast(toast.id)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
