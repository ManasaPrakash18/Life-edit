import React from 'react';
import { Lightbulb, Bell, CheckSquare, MessageCircle } from 'lucide-react';
import {
  CATEGORY_META,
  type CaptureType,
  type EnergyLevel,
  type LifeCategory,
} from '@life-edit/shared';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { Button, Modal } from '../ui';
import { cn } from '../../lib/utils';

const CAPTURE_TYPES: Array<{ id: CaptureType; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'task', label: 'Task', icon: CheckSquare },
  { id: 'idea', label: 'Idea', icon: Lightbulb },
  { id: 'reminder', label: 'Reminder', icon: Bell },
  { id: 'thought', label: 'Thought', icon: MessageCircle },
];

export function QuickCaptureModal() {
  const open = useLifeEditStore((s) => s.quickCaptureOpen);
  const setOpen = useLifeEditStore((s) => s.setQuickCaptureOpen);
  const addQuickCapture = useLifeEditStore((s) => s.addQuickCapture);

  const [title, setTitle] = React.useState('');
  const [captureType, setCaptureType] = React.useState<CaptureType>('task');
  const [category, setCategory] = React.useState<LifeCategory>('personal_growth');
  const [energy, setEnergy] = React.useState<EnergyLevel>('low');
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useLifeEditStore.getState().quickCaptureOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setOpen]);

  React.useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addQuickCapture({ title, captureType, category, energyRequired: energy });
    setTitle('');
    setOpen(false);
  };

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Quick Capture"
      subtitle="Get it out of your head — it lands gently in your Inbox."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="qc-title" className="sr-only">
            What is on your mind?
          </label>
          <input
            ref={inputRef}
            id="qc-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Check DSA playlist, buy oats, reel hook idea..."
            className="w-full h-12 px-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CAPTURE_TYPES.map((item) => {
            const Icon = item.icon;
            const active = captureType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCaptureType(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer',
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-transparent'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
              Life category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as LifeCategory)}
              className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            >
              {Object.values(CATEGORY_META).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
              Energy needed
            </label>
            <select
              value={energy}
              onChange={(e) => setEnergy(e.target.value as EnergyLevel)}
              className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
            >
              <option value="low">Low energy</option>
              <option value="medium">Medium energy</option>
              <option value="high">High focus</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-[var(--text-muted)]">Shortcut: Cmd / Ctrl + K</span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim()}>
              Park in Inbox
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
