import React from 'react';
import { Check, Dices, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button } from '../components/ui';
import {
  FunActivityIllustration,
  RetroClockIllustration,
  SpinWheelIllustration,
  type FunIllustrationKey,
} from '../components/fun/FunIllustrations';
import { GuidedBreathing } from '../components/focus/GuidedBreathing';
import { cn } from '../lib/utils';

interface FunActivity {
  id: string;
  shortLabel: string;
  title: string;
  mins: number;
  tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream';
  vibe: string;
  kind: FunIllustrationKey;
}

const FUN_ACTIVITIES: FunActivity[] = [
  { id: 'fun-1', shortLabel: 'Crochet', title: '2 rows of crochet with a warm drink', mins: 15, tone: 'pink', vibe: 'Cozy', kind: 'crochet' },
  { id: 'fun-2', shortLabel: 'Dance', title: 'Play 2 favourite songs & dance in your room', mins: 8, tone: 'peach', vibe: 'Energy', kind: 'dance' },
  { id: 'fun-3', shortLabel: 'Doodle', title: 'Doodle something silly on scrap paper', mins: 10, tone: 'cream', vibe: 'Playful', kind: 'doodle' },
  { id: 'fun-4', shortLabel: 'Friend', title: 'Send a funny voice note to a friend', mins: 5, tone: 'sky', vibe: 'Social', kind: 'friend' },
  { id: 'fun-5', shortLabel: 'Window', title: 'Look outside & spot 3 calm details', mins: 5, tone: 'mint', vibe: 'Reset', kind: 'window' },
  { id: 'fun-6', shortLabel: 'Reel', title: 'Jot 1 funny relatable reel hook idea', mins: 10, tone: 'lavender', vibe: 'Creative', kind: 'reel' },
  { id: 'fun-7', shortLabel: 'Song', title: 'Close your eyes for 1 comfort song', mins: 4, tone: 'pink', vibe: 'Calm', kind: 'music' },
  { id: 'fun-8', shortLabel: 'Origami', title: 'Fold a tiny paper boat or crane', mins: 8, tone: 'sky', vibe: 'Hands-on', kind: 'origami' },
  { id: 'fun-9', shortLabel: 'Walk', title: 'Unhurried corridor or terrace walk', mins: 10, tone: 'mint', vibe: 'Fresh Air', kind: 'walk' },
  { id: 'fun-10', shortLabel: 'Photo', title: 'Snap 1 aesthetic photo of your cup or sky', mins: 5, tone: 'peach', vibe: 'Memory', kind: 'photo' },
  { id: 'fun-11', shortLabel: 'Yawn', title: 'Big lazy arms-up yawn & shoulder shake', mins: 3, tone: 'cream', vibe: 'Instant', kind: 'stretch' },
  { id: 'fun-12', shortLabel: 'Story', title: 'Read 4 fun pages of a non-study book', mins: 12, tone: 'lavender', vibe: 'Cozy', kind: 'story' },
];

export function FunZonePage() {
  const pushToast = useLifeEditStore((s) => s.pushToast);
  const triggerCelebration = useLifeEditStore((s) => s.triggerCelebration);

  const [picked, setPicked] = React.useState<FunActivity | null>(null);
  const [rotationDeg, setRotationDeg] = React.useState(0);
  const [spinning, setSpinning] = React.useState(false);
  const [fullscreenOpen, setFullscreenOpen] = React.useState(false);

  // Timer for picked fun activity
  const [secondsLeft, setSecondsLeft] = React.useState(0);
  const [running, setRunning] = React.useState(false);

  const selectActivity = React.useCallback((act: FunActivity) => {
    setPicked(act);
    setSecondsLeft(act.mins * 60);
    setRunning(false);
    setFullscreenOpen(true);
  }, []);

  React.useEffect(() => {
    if (!running || !picked) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          triggerCelebration();
          pushToast(`Hope you enjoyed: ${picked.title}!`, picked.tone);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, picked, pushToast, triggerCelebration]);

  const handleSpinWheel = () => {
    if (spinning) return;
    setFullscreenOpen(true);
    setPicked(null);
    setRunning(false);
    setSpinning(true);

    const targetIdx = Math.floor(Math.random() * FUN_ACTIVITIES.length);
    const sliceAngle = 360 / FUN_ACTIVITIES.length;
    const sliceCenter = targetIdx * sliceAngle + sliceAngle / 2;
    const desiredFinal = (360 - sliceCenter) % 360;
    const extraSpins = 5 * 360;
    const currentMod = rotationDeg % 360;
    const delta = extraSpins + ((desiredFinal - currentMod + 360) % 360);

    // Trigger rotation on next frame so fullscreen wheel mounts cleanly first
    window.requestAnimationFrame(() => {
      setRotationDeg((prev) => prev + delta);
    });

    window.setTimeout(() => {
      setSpinning(false);
      const chosen = FUN_ACTIVITIES[targetIdx];
      setPicked(chosen);
      setSecondsLeft(chosen.mins * 60);
      triggerCelebration();
    }, 3150);
  };

  const totalSecs = picked ? picked.mins * 60 : 1;
  const progressPct = picked ? ((totalSecs - secondsLeft) / totalSecs) * 100 : 0;
  const mm = Math.floor(secondsLeft / 60);
  const ss = secondsLeft % 60;

  // Full-Screen Wheel Spinning & Picked Fun Task + Loader Clock Overlay
  if (fullscreenOpen) {
    return (
      <div
        className={cn(
          'fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center overflow-y-auto',
          picked ? `tone-${picked.tone}` : 'tone-cream',
        )}
      >
        <div className="absolute top-5 right-5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRunning(false);
              setSpinning(false);
              setFullscreenOpen(false);
            }}
          >
            <X className="w-4 h-4" /> Close
          </Button>
        </div>

        {spinning || !picked ? (
          /* Full-Screen Wheel Spinning View */
          <div className="w-full max-w-md space-y-6 animate-pop-in">
            <Badge tone="pink">Spinning your surprise…</Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
              Pick a joyful break!
            </h1>
            <div className="flex justify-center py-2">
              <SpinWheelIllustration
                labels={FUN_ACTIVITIES.map((a) => a.shortLabel)}
                rotationDeg={rotationDeg}
                spinning={spinning}
                className="w-72 h-72 sm:w-80 sm:h-80"
              />
            </div>
            <p className="text-xs font-semibold opacity-80">
              Letting the wheel choose saves decision energy.
            </p>
          </div>
        ) : (
          /* Full-Screen Revealed Fun Task + Related Illustration + Loader Clock Timer */
          <div className="w-full max-w-xl space-y-6 animate-pop-in">
            <div className="flex flex-wrap justify-center gap-2">
              <Badge tone="neutral">{picked.vibe}</Badge>
              <Badge tone="cream">{picked.mins} min break</Badge>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] leading-tight">
              {picked.title}
            </h1>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-7 py-2">
              <FunActivityIllustration
                kind={picked.kind}
                className="w-36 h-36 sm:w-40 sm:h-40 hover-wiggle"
              />
              <div className="flex flex-col items-center gap-2">
                <RetroClockIllustration
                  progressPct={progressPct}
                  running={running}
                  className="w-36 h-36 sm:w-40 sm:h-40"
                />
                <p className="text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
                  {String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}
                </p>
                {/* Matching linear loader bar underneath clock */}
                <div className="w-40 h-2.5 rounded-full border-2 border-[var(--ink)] bg-[var(--bg-surface)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--primary)]"
                    style={{
                      width: `${progressPct}%`,
                      transition: running ? 'width 1s linear' : 'width 250ms ease',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button size="lg" onClick={() => setRunning((r) => !r)} className="min-w-[140px]">
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? 'Pause' : 'Start Timer'}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(picked.mins * 60);
                }}
              >
                <RotateCcw className="w-4 h-4" /> Reset
              </Button>
              <Button
                size="lg"
                variant="soft"
                onClick={() => {
                  setRunning(false);
                  triggerCelebration();
                  pushToast('Nice recharge! Back whenever you’re ready.', 'mint');
                  setFullscreenOpen(false);
                }}
              >
                <Check className="w-4 h-4" /> Done!
              </Button>
              <Button size="lg" variant="ghost" onClick={handleSpinWheel}>
                <Dices className="w-4 h-4" /> Spin Again
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Wheel Preview */}
      <section className="rounded-3xl border-2 border-[var(--ink)] tone-pink p-6 sm:p-7 shadow-[var(--shadow-md)] animate-pop-in">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-7">
          <div className="space-y-3 max-w-xl text-center lg:text-left">
            <div className="flex flex-wrap justify-center lg:justify-start gap-2">
              <Badge tone="cream">12 Fun Breaks</Badge>
              <Badge tone="mint">Zero productivity guilt</Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">
              Fun &amp; Joy Wheel
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Tap <strong>Spin the Fun Wheel!</strong> for a full-screen spin, matching illustration,
              and a retro loader-clock timer built just for that break.
            </p>
            <div className="flex flex-wrap justify-center lg:justify-start gap-2">
              <Button size="lg" onClick={handleSpinWheel}>
                <Dices className="w-4 h-4" /> Spin the Fun Wheel!
              </Button>
              {picked && (
                <Button size="lg" variant="secondary" onClick={() => setFullscreenOpen(true)}>
                  Resume {picked.shortLabel}
                </Button>
              )}
            </div>
          </div>

          <div className="shrink-0 py-1 cursor-pointer" onClick={handleSpinWheel}>
            <SpinWheelIllustration
              labels={FUN_ACTIVITIES.map((a) => a.shortLabel)}
              rotationDeg={rotationDeg}
              spinning={false}
              className="w-56 h-56 sm:w-60 sm:h-60"
            />
          </div>
        </div>
      </section>

      {/* All 12 Colour-Blocked Fun Activity Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FUN_ACTIVITIES.map((act) => {
          const active = picked?.id === act.id;
          return (
            <button
              key={act.id}
              onClick={() => selectActivity(act)}
              className={cn(
                'card-surface p-4 text-left transition cursor-pointer card-surface-hover flex items-center gap-3.5',
                `tone-${act.tone}`,
                active && 'ring-2 ring-[var(--primary)]',
              )}
            >
              <FunActivityIllustration kind={act.kind} className="w-16 h-16 shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <Badge tone="neutral">
                    <Sparkles className="w-3 h-3" /> {act.mins} min
                  </Badge>
                  <span className="text-[10px] font-bold opacity-75">{act.vibe}</span>
                </div>
                <p className="text-xs font-extrabold leading-snug">{act.title}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Explicit Guided Box Breathing */}
      <GuidedBreathing />
    </div>
  );
}
