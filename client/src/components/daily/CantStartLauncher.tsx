import React from 'react';
import { Pause, Play, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { playPaperClick, playWarmChime } from '../../lib/uiSounds';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { useLifeWorldStore } from '../../stores/useLifeWorldStore';
import { Button, Modal } from '../ui';

const TWO_MIN_ACTIONS = [
  'Put phone face down across the room & open just ONE tab.',
  'Write only the problem title or heading in a blank note.',
  'Drink a sip of water, roll your shoulders 3 times, sit back down.',
  'Read just the first 3 lines of the problem or topic.',
  'Close all extra tabs except the one you need right now.',
  'Set a messy 1-line goal: "I will only look at this for 5 minutes."',
];

const LAUNCH_SECONDS = 5 * 60;

export function CantStartLauncher() {
  const pushToast = useLifeEditStore((s) => s.pushToast);
  const addCoins = useLifeWorldStore((s) => s.addCoins);
  const unlockSticker = useLifeWorldStore((s) => s.unlockSticker);

  const [open, setOpen] = React.useState(false);
  const [actionIdx, setActionIdx] = React.useState(0);
  const [secondsLeft, setSecondsLeft] = React.useState(LAUNCH_SECONDS);
  const [running, setRunning] = React.useState(false);

  React.useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playWarmChime();
          addCoins(15);
          unlockSticker('stk-just-start');
          pushToast('You started! +15 Coins — you can stop right now or keep going.', 'mint');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, addCoins, unlockSticker, pushToast]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const openFresh = () => {
    playPaperClick();
    setActionIdx((prev) => (prev + 1) % TWO_MIN_ACTIONS.length);
    setSecondsLeft(LAUNCH_SECONDS);
    setRunning(false);
    setOpen(true);
  };

  return (
    <>
      {/* Always-reachable compact button (positioned cleanly above mobile bottom bar) */}
      <button
        onClick={openFresh}
        className="nb-btn fixed right-4 bottom-20 md:bottom-5 z-20 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-extrabold tone-peach cursor-pointer"
        aria-label="Can't start 5-minute launcher"
        title="Feeling stuck? Launch a gentle 5-minute start"
      >
        <Zap className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Can’t Start?</span>
        <span className="sm:hidden">5m</span>
      </button>

      <Modal
        open={open}
        onClose={() => {
          setRunning(false);
          setOpen(false);
        }}
        title="5-Minute “Just Start” Launcher"
        subtitle="Zero perfectionism. You are completely allowed to stop at 0:00."
      >
        <div className="space-y-5 text-center">
          <div className="rounded-2xl border-2 border-[var(--ink)] tone-lavender p-4 space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-75 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Tiny 2-Minute Physical Step
            </p>
            <p className="text-sm font-extrabold leading-relaxed">
              {TWO_MIN_ACTIONS[actionIdx]}
            </p>
            <button
              onClick={() => {
                playPaperClick();
                setActionIdx((prev) => (prev + 1) % TWO_MIN_ACTIONS.length);
              }}
              className="text-[11px] font-bold underline cursor-pointer opacity-80"
            >
              Give me another tiny step
            </button>
          </div>

          <div className="py-2">
            <p className="text-5xl font-extrabold tabular-nums tracking-tight text-[var(--text-primary)]">
              {mm}:{ss}
            </p>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {secondsLeft === 0
                ? 'Done! Starting was the hardest part — proud of you.'
                : running
                  ? 'Just stay curious for a few minutes.'
                  : 'Tap Start whenever your hands are ready.'}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <Button
              onClick={() => {
                playPaperClick();
                if (secondsLeft === 0) setSecondsLeft(LAUNCH_SECONDS);
                setRunning((r) => !r);
              }}
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? 'Pause' : secondsLeft === 0 ? 'Run Another 5m' : 'Start 5 Minutes'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(LAUNCH_SECONDS);
              }}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
