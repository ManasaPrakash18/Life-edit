import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, Headphones, Sparkles, Sun } from 'lucide-react';
import type { DsaDailyPlan, EnergyLevel } from '@life-edit/shared';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { useLifeWorldStore } from '../../stores/useLifeWorldStore';
import { apiRequest } from '../../lib/apiClient';
import { playPaperClick, playUnlockPop } from '../../lib/uiSounds';
import { Badge, Button, Modal } from '../ui';
import { cn } from '../../lib/utils';

const SEEN_KEY_PREFIX = 'life-edit-morning-seen-';

function getTodayKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2027';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function MorningStartModal({
  forceOpen,
  onCloseForce,
}: {
  forceOpen?: boolean;
  onCloseForce?: () => void;
}) {
  const navigate = useNavigate();
  const tasks = useLifeEditStore((s) => s.tasks);
  const setAppMode = useLifeEditStore((s) => s.setAppMode);
  const setActiveFocusTaskId = useLifeEditStore((s) => s.setActiveFocusTaskId);
  const addCoins = useLifeWorldStore((s) => s.addCoins);
  const unlockSticker = useLifeWorldStore((s) => s.unlockSticker);

  const todayKey = getTodayKey();
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [energy, setEnergy] = React.useState<EnergyLevel | null>(null);
  const [dsaPlan, setDsaPlan] = React.useState<DsaDailyPlan | null>(null);

  React.useEffect(() => {
    try {
      const seen = window.localStorage.getItem(`${SEEN_KEY_PREFIX}${todayKey}`);
      if (!seen) {
        setOpen(true);
      }
    } catch {
      // ignore storage issues
    }
  }, [todayKey]);

  React.useEffect(() => {
    if (forceOpen) {
      setStep(1);
      setOpen(true);
    }
  }, [forceOpen]);

  React.useEffect(() => {
    if (!open) return;
    void apiRequest<{ plan: DsaDailyPlan }>('/dsa/today')
      .then((res) => setDsaPlan(res.plan))
      .catch(() => setDsaPlan(null));
  }, [open]);

  const dismiss = () => {
    try {
      window.localStorage.setItem(`${SEEN_KEY_PREFIX}${todayKey}`, 'true');
    } catch {
      // ignore
    }
    setOpen(false);
    onCloseForce?.();
  };

  const openTasks = tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
  const recommendedTask =
    (energy === 'low'
      ? openTasks.find((t) => t.energyRequired === 'low')
      : openTasks.find((t) => t.isDailyPriority)) ?? openTasks[0];

  const handlePickEnergy = (level: EnergyLevel) => {
    playPaperClick();
    setEnergy(level);
    if (level === 'low') setAppMode('low_energy');
    else setAppMode('standard');
    setStep(2);
  };

  const handleLaunchFocus = () => {
    playUnlockPop();
    addCoins(10);
    unlockSticker('stk-morning-start');
    if (recommendedTask) {
      setActiveFocusTaskId(recommendedTask.id);
    }
    dismiss();
    navigate('/focus');
  };

  return (
    <Modal
      open={open}
      onClose={dismiss}
      title="60-Second Morning Start"
      subtitle={`Step ${step} of 3 · Zero pressure, just one clear runway`}
    >
      <div className="space-y-4">
        {/* Progress Dots */}
        <div className="flex gap-1.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={cn(
                'h-2 flex-1 rounded-full border border-[var(--ink)] transition-all',
                n <= step ? 'bg-[var(--primary)]' : 'bg-[var(--bg-surface-muted)]',
              )}
            />
          ))}
        </div>

        {/* STEP 1: Energy Check */}
        {step === 1 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Sun className="w-4.5 h-4.5 text-[var(--primary)]" />
              How does your energy feel today?
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'low', label: 'Low & Gentle', desc: 'Keep steps tiny & kind', tone: 'cream' },
                  { id: 'medium', label: 'Okay / Steady', desc: 'Balanced Top 3 pace', tone: 'sky' },
                  { id: 'high', label: 'Fired Up', desc: 'Ready for a deep sprint', tone: 'mint' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handlePickEnergy(opt.id)}
                  className={cn(
                    'card-surface card-surface-hover p-3.5 text-left space-y-1 cursor-pointer',
                    `tone-${opt.tone}`,
                  )}
                >
                  <p className="text-sm font-extrabold">{opt.label}</p>
                  <p className="text-[11px] opacity-80">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: Today's 2 DSA Problems */}
        {step === 2 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-extrabold">Today’s 2 Adaptive DSA Problems</p>
              <Badge tone="lavender">{dsaPlan?.learningFocus ?? 'Daily Log'}</Badge>
            </div>

            {dsaPlan ? (
              <div className="space-y-2">
                {dsaPlan.questions.map((q) => (
                  <div
                    key={q.problemId}
                    className={cn(
                      'rounded-2xl border-2 border-[var(--ink)] p-3 flex items-center justify-between gap-3',
                      q.slot === 1 ? 'tone-lavender' : 'tone-sky',
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate">
                        Q{q.slot}: {q.title}
                      </p>
                      <p className="text-[11px] opacity-80">
                        {q.topic} · {q.difficulty} · ~{q.estimatedMinutes}m
                      </p>
                    </div>
                    <a href={q.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      <Button size="sm" variant="secondary">
                        <ExternalLink className="w-3 h-3" /> Open
                      </Button>
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-cream p-3 text-xs">
                Open Career OS → Daily DSA Log anytime to load your 2 adaptive problems.
              </div>
            )}

            <div className="flex justify-between pt-1">
              <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                ← Back
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  playPaperClick();
                  setStep(3);
                }}
              >
                Next Tiny Step <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: One Tiny Win into Focus Room */}
        {step === 3 && (
          <div className="space-y-3.5">
            <div className="rounded-2xl border-2 border-[var(--ink)] tone-mint p-4 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-extrabold uppercase tracking-wide">
                  Your First Tiny Step
                </span>
              </div>
              <p className="text-base font-extrabold">
                {recommendedTask?.title ?? 'Open one note for 5 minutes'}
              </p>
              <p className="text-xs opacity-85">
                First physical move: {recommendedTask?.nextAction ?? 'Sit down, sip water, and begin.'}
              </p>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={dismiss}>
                Just show Dashboard
              </Button>
              <Button size="sm" onClick={handleLaunchFocus}>
                <Headphones className="w-4 h-4" /> Start in Focus Room (+10 🪙)
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
