import React from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Button } from '../ui';
import { cn } from '../../lib/utils';

type PhaseKey = 'inhale' | 'hold_in' | 'exhale' | 'hold_out';

const PHASES: Array<{
  key: PhaseKey;
  label: string;
  voiceText: string;
  instruction: string;
  seconds: number;
  fill: string;
  scale: number;
  tone: 'mint' | 'cream' | 'sky' | 'peach';
}> = [
  {
    key: 'inhale',
    label: 'Breathe In',
    voiceText: 'Breathe in',
    instruction: 'Inhale gently through your nose as the circle grows.',
    seconds: 4,
    fill: '#D8E7D9',
    scale: 1.0,
    tone: 'mint',
  },
  {
    key: 'hold_in',
    label: 'Hold',
    voiceText: 'Hold',
    instruction: 'Keep your breath steady. Drop your shoulders down.',
    seconds: 4,
    fill: '#E5DCC9',
    scale: 1.0,
    tone: 'cream',
  },
  {
    key: 'exhale',
    label: 'Breathe Out',
    voiceText: 'Breathe out',
    instruction: 'Exhale slowly through your mouth as the circle shrinks.',
    seconds: 4,
    fill: '#D8E3EA',
    scale: 0.68,
    tone: 'sky',
  },
  {
    key: 'hold_out',
    label: 'Rest & Hold',
    voiceText: 'Hold and rest',
    instruction: 'Pause quietly for four seconds before the next breath.',
    seconds: 4,
    fill: '#EDDCC9',
    scale: 0.68,
    tone: 'peach',
  },
];

export function GuidedBreathing({ compact = false }: { compact?: boolean }) {
  const [running, setRunning] = React.useState(false);
  const [phaseIdx, setPhaseIdx] = React.useState(0);
  const [secLeft, setSecLeft] = React.useState(4);
  const [rounds, setRounds] = React.useState(0);
  const [voiceOn, setVoiceOn] = React.useState(false);

  const phase = PHASES[phaseIdx];

  const speak = React.useCallback(
    (text: string) => {
      if (!voiceOn || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 0.85;
        utter.pitch = 1;
        window.speechSynthesis.speak(utter);
      } catch {
        // Non-blocking
      }
    },
    [voiceOn],
  );

  React.useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        const nextIdx = (phaseIdx + 1) % PHASES.length;
        setPhaseIdx(nextIdx);
        if (nextIdx === 0) setRounds((r) => r + 1);
        speak(PHASES[nextIdx].voiceText);
        return PHASES[nextIdx].seconds;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phaseIdx, speak]);

  React.useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggle = () => {
    const next = !running;
    setRunning(next);
    if (next) speak(PHASES[phaseIdx].voiceText);
  };

  const handleReset = () => {
    setRunning(false);
    setPhaseIdx(0);
    setSecLeft(4);
    setRounds(0);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <div
      className={cn(
        'card-surface p-5 sm:p-6 space-y-5',
        `tone-${phase.tone}`,
        compact && 'p-4 space-y-4',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[var(--text-primary)]">
            Guided Box Breathing (4–4–4–4)
          </h3>
          <p className="text-xs opacity-85">
            {running ? phase.instruction : 'Tap Start — I will tell you exactly when to breathe in, hold, and exhale.'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={voiceOn ? 'primary' : 'secondary'}
            onClick={() => setVoiceOn((v) => !v)}
          >
            {voiceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {voiceOn ? 'Voice On' : 'Voice Off'}
          </Button>
          {rounds > 0 && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] tabular-nums">
              {rounds} round{rounds === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>

      {/* Explicit Visual Illustration showing Inhale / Hold / Exhale / Rest */}
      <div className="flex flex-col items-center justify-center py-2">
        <div className="relative w-48 h-48 flex items-center justify-center">
          <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
            {/* Outer dashed guide box ring */}
            <circle
              cx="100"
              cy="100"
              r="88"
              fill="none"
              stroke="#332E29"
              strokeWidth="2.5"
              strokeDasharray={phase.key.startsWith('hold') ? '8 8' : 'none'}
            />
            {/* Breathing animated inner orb */}
            <g
              style={{
                transformOrigin: '100px 100px',
                transform: `scale(${running ? phase.scale : 0.82})`,
                transition: 'transform 3.6s ease-in-out',
              }}
            >
              <circle cx="100" cy="100" r="76" fill={phase.fill} stroke="#332E29" strokeWidth="3" />
              <circle cx="100" cy="100" r="56" fill="#F7F3EA" stroke="#332E29" strokeWidth="2" />
            </g>
            {/* Directional arrows for inhale (up) & exhale (down) */}
            {phase.key === 'inhale' && (
              <g stroke="#1E6B68" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M100 34V18M92 26L100 18L108 26" />
              </g>
            )}
            {phase.key === 'exhale' && (
              <g stroke="#477FA3" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M100 166V182M92 174L100 182L108 174" />
              </g>
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-4xl font-extrabold tabular-nums text-[var(--text-primary)] leading-none">
              {secLeft}
            </span>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)] mt-1">
              {phase.label}
            </span>
          </div>
        </div>
      </div>

      {/* 4-Step Visual Cue Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {PHASES.map((p, i) => (
          <div
            key={p.key}
            className={cn(
              'rounded-xl border-2 px-2.5 py-2 text-center text-[11px] font-bold transition',
              i === phaseIdx && running
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                : 'bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] border-[var(--ink)]/30',
            )}
          >
            {i + 1}. {p.label} ({p.seconds}s)
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2.5">
        <Button onClick={handleToggle} className="min-w-[130px]">
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? 'Pause' : 'Start Breathing'}
        </Button>
        <Button variant="secondary" onClick={handleReset}>
          <RotateCcw className="w-4 h-4" /> Reset
        </Button>
      </div>
    </div>
  );
}
