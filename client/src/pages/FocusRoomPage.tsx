import React from 'react';
import {
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DistractionItem } from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { ambientAudio, type AmbientSoundType } from '../lib/ambientAudio';
import { Badge, Button, Card, ProgressRing, SectionHeader } from '../components/ui';
import { FocusVinylSticker } from '../components/ui/EditorialIllustrations';
import { cn, createId } from '../lib/utils';

type TimerPreset = 'focus' | 'short_break' | 'long_break';

export function FocusRoomPage() {
  const tasks = useLifeEditStore((s) => s.tasks);
  const activeFocusTaskId = useLifeEditStore((s) => s.activeFocusTaskId);
  const setActiveFocusTaskId = useLifeEditStore((s) => s.setActiveFocusTaskId);
  const recordFocusSession = useLifeEditStore((s) => s.recordFocusSession);
  const promoteDistractionToInbox = useLifeEditStore((s) => s.promoteDistractionToInbox);
  const focusHistory = useLifeEditStore((s) => s.focusHistory);

  const openTasks = tasks.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
  const selectedTask = openTasks.find((t) => t.id === activeFocusTaskId) ?? openTasks[0];

  const [durations, setDurations] = React.useState<Record<TimerPreset, number>>({
    focus: 25,
    short_break: 5,
    long_break: 15,
  });
  const [preset, setPreset] = React.useState<TimerPreset>('focus');
  const [secondsLeft, setSecondsLeft] = React.useState(25 * 60);
  const [isRunning, setIsRunning] = React.useState(false);
  const [zenMode, setZenMode] = React.useState(false);
  const [showCustom, setShowCustom] = React.useState(false);
  const [sessionGoal, setSessionGoal] = React.useState('');
  const [phoneIntention, setPhoneIntention] = React.useState('Silent & face-down');
  const [reflectionNote, setReflectionNote] = React.useState('');
  const [completedBanner, setCompletedBanner] = React.useState<string | null>(null);

  const [soundType, setSoundType] = React.useState<AmbientSoundType>('off');
  const [volume, setVolume] = React.useState(0.4);

  const [distractionInput, setDistractionInput] = React.useState('');
  const [distractions, setDistractions] = React.useState<DistractionItem[]>([]);

  const totalSeconds = Math.max(60, durations[preset] * 60);
  const elapsedPct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);

  // Stop ambient audio on unmount
  React.useEffect(() => {
    return () => ambientAudio.stop();
  }, []);

  React.useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setIsRunning(false);
          if (preset === 'focus') {
            recordFocusSession({
              taskId: selectedTask?.id,
              taskTitle: selectedTask?.title ?? 'Focused sprint',
              plannedMinutes: durations.focus,
              actualMinutes: durations.focus,
              distractions,
            });
            setCompletedBanner(`Completed ${durations.focus}m focus sprint! Ready for a short break?`);
          } else {
            setCompletedBanner('Break finished — come back gently whenever ready.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, preset, durations.focus, recordFocusSession, selectedTask, distractions]);

  const handlePresetChange = (next: TimerPreset) => {
    setIsRunning(false);
    setCompletedBanner(null);
    setPreset(next);
    setSecondsLeft(durations[next] * 60);
  };

  const handleUpdateDuration = (key: TimerPreset, mins: number) => {
    const safe = Math.max(1, Math.min(120, mins || 1));
    setDurations((prev) => ({ ...prev, [key]: safe }));
    if (key === preset && !isRunning) {
      setSecondsLeft(safe * 60);
    }
  };

  const handleFinishEarly = () => {
    setIsRunning(false);
    const spentMinutes = Math.max(1, Math.round((totalSeconds - secondsLeft) / 60));
    if (preset === 'focus') {
      recordFocusSession({
        taskId: selectedTask?.id,
        taskTitle: selectedTask?.title ?? 'Focused sprint',
        plannedMinutes: durations.focus,
        actualMinutes: spentMinutes,
        distractions,
      });
      setCompletedBanner(`Logged ${spentMinutes} min of focus! Great work starting.`);
    }
    setSecondsLeft(totalSeconds);
    setZenMode(false);
  };

  const handleSoundSelect = (next: AmbientSoundType) => {
    setSoundType(next);
    ambientAudio.play(next, volume);
  };

  const handleAddDistraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!distractionInput.trim()) return;
    setDistractions((prev) => [
      { id: createId('dis'), text: distractionInput.trim(), createdAt: new Date().toISOString() },
      ...prev,
    ]);
    setDistractionInput('');
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const clockText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const ringColor = preset === 'focus' ? 'var(--primary)' : 'var(--mint-solid)';
  const ringTrack = preset === 'focus' ? 'var(--lavender-bg)' : 'var(--mint-bg)';

  // True Distraction-Free Zen Mode Overlay
  if (zenMode) {
    return (
      <div className="fixed inset-0 z-50 bg-[var(--bg-canvas)] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-full max-w-lg space-y-8">
          <div className="flex items-center justify-between">
            <Badge tone={preset === 'focus' ? 'lavender' : 'mint'}>
              {preset === 'focus' ? 'Zen Focus Mode' : 'Break Sanctuary'}
            </Badge>
            <Button variant="ghost" size="sm" onClick={() => setZenMode(false)}>
              <Minimize2 className="w-4 h-4" /> Exit Zen
            </Button>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
              {selectedTask?.title ?? 'Focused Session'}
            </h1>
            {sessionGoal && (
              <p className="text-xs text-[var(--text-secondary)]">Goal: {sessionGoal}</p>
            )}
          </div>

          <div className="flex justify-center">
            <ProgressRing value={elapsedPct} size={260} stroke={14} color={ringColor} track={ringTrack}>
              <div>
                <p className="text-6xl font-extrabold tabular-nums text-[var(--text-primary)] tracking-tight">
                  {clockText}
                </p>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)] mt-1">
                  {isRunning ? 'In flow' : 'Paused'}
                </p>
              </div>
            </ProgressRing>
          </div>

          <div className="flex items-center justify-center gap-3">
            <Button size="lg" onClick={() => setIsRunning((r) => !r)} className="min-w-[140px]">
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Pause' : 'Resume'}
            </Button>
            <Button size="lg" variant="secondary" onClick={handleFinishEarly}>
              <Check className="w-4 h-4" /> Finish
            </Button>
          </div>

          {/* Minimal distraction parking input */}
          <form onSubmit={handleAddDistraction} className="flex gap-2 pt-2">
            <input
              type="text"
              value={distractionInput}
              onChange={(e) => setDistractionInput(e.target.value)}
              placeholder="Distraction popped up? Park it & stay here..."
              className="flex-1 h-10 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
            />
            <Button type="submit" size="icon" variant="soft" aria-label="Park distraction">
              <Plus className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Phase 4 · Distraction-Free Sanctuary"
        title="Focus Room"
        description="Customizable Pomodoro timer, Zen fullscreen focus overlay, ambient soundscapes, and a parking lot for wandering thoughts."
        action={
          <div className="flex items-center gap-3">
            <FocusVinylSticker className={cn('hidden sm:block w-11 h-11', isRunning && 'animate-spin-slow')} />
            <Button variant="secondary" size="sm" onClick={() => setShowCustom((v) => !v)}>
              <SlidersHorizontal className="w-3.5 h-3.5" /> Customize
            </Button>
            <Button variant="soft" size="sm" onClick={() => setZenMode(true)}>
              <Maximize2 className="w-3.5 h-3.5" /> Zen Mode
            </Button>
          </div>
        }
      />

      {completedBanner && (
        <Card className="tone-mint border-2 space-y-3 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> {completedBanner}
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => handlePresetChange('short_break')}>
                Start {durations.short_break}m Break
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setCompletedBanner(null)}>
                Dismiss
              </Button>
            </div>
          </div>
          <input
            type="text"
            value={reflectionNote}
            onChange={(e) => setReflectionNote(e.target.value)}
            placeholder="Optional 1-line reflection: what clicked or distracted you?"
            className="w-full h-9 px-3 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
        </Card>
      )}

      {showCustom && (
        <Card className="grid sm:grid-cols-3 gap-4 border-[var(--lavender-border)] tone-lavender">
          {(['focus', 'short_break', 'long_break'] as TimerPreset[]).map((key) => (
            <div key={key}>
              <label className="block text-[11px] font-bold uppercase tracking-wide mb-1 opacity-85">
                {key.replace('_', ' ')} (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={durations[key]}
                onChange={(e) => handleUpdateDuration(key, Number(e.target.value))}
                className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-bold text-[var(--text-primary)] tabular-nums"
              />
            </div>
          ))}
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Timer Card */}
        <Card className="lg:col-span-7 flex flex-col items-center text-center p-6 sm:p-9 space-y-6 tone-lavender border-2">
          <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-1 gap-1">
            {(
              [
                { id: 'focus', label: 'Focus' },
                { id: 'short_break', label: 'Short Break' },
                { id: 'long_break', label: 'Long Break' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => handlePresetChange(item.id)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition',
                  preset === item.id
                    ? 'bg-[var(--primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                )}
              >
                {item.label} ({durations[item.id]}m)
              </button>
            ))}
          </div>

          <div className="w-full max-w-md space-y-2.5 text-left">
            <select
              value={selectedTask?.id ?? ''}
              onChange={(e) => setActiveFocusTaskId(e.target.value || null)}
              aria-label="Choose focus task"
              className="w-full h-11 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)]"
            >
              {openTasks.length === 0 && <option value="">Open focus session</option>}
              {openTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={sessionGoal}
              onChange={(e) => setSessionGoal(e.target.value)}
              placeholder="Session goal: What does 'done enough' look like?"
              className="w-full h-9 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-xs text-[var(--text-primary)]"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-bold uppercase opacity-75">Phone intention:</span>
              {['Silent & face-down', 'Across the room', 'In bag', 'Emergency calls only'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPhoneIntention(opt)}
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer',
                    phoneIntention === opt
                      ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                      : 'bg-[var(--bg-surface)]/75 border-[var(--ink)]/35',
                  )}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <ProgressRing value={elapsedPct} size={220} stroke={12} color={ringColor} track={ringTrack}>
            <div className="space-y-1">
              <p className="text-5xl font-extrabold tabular-nums text-[var(--text-primary)] tracking-tight">
                {clockText}
              </p>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                {preset.replace('_', ' ')}
              </p>
            </div>
          </ProgressRing>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={() => setIsRunning((r) => !r)} className="min-w-[136px]">
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Pause' : 'Start'}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(totalSeconds);
              }}
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </Button>
            <Button size="lg" variant="soft" onClick={handleFinishEarly}>
              <Check className="w-4 h-4" /> Finish &amp; Log
            </Button>
          </div>
        </Card>

        {/* Right Side: Ambient Audio + Parking Lot + History */}
        <div className="lg:col-span-5 space-y-5">
          {/* Ambient Soundscapes */}
          <Card className="space-y-3 tone-sky border-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold inline-flex items-center gap-2 text-[var(--text-primary)]">
                {soundType === 'off' ? (
                  <VolumeX className="w-4 h-4 text-[var(--text-muted)]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[var(--primary)]" />
                )}
                Focus Audio (Built-in)
              </h2>
              <Badge tone={soundType === 'off' ? 'neutral' : 'sky'}>
                {soundType === 'off' ? 'Muted' : soundType}
              </Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'rain', label: 'Rain' },
                  { id: 'brown', label: 'Brown' },
                  { id: 'hum', label: 'Calm' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleSoundSelect(s.id)}
                  className={cn(
                    'py-2 rounded-xl text-xs font-semibold border cursor-pointer transition',
                    soundType === s.id
                      ? 'tone-sky border-[var(--sky-border)] font-bold'
                      : 'bg-[var(--bg-surface-muted)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)]',
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {soundType !== 'off' && (
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  ambientAudio.setVolume(v);
                }}
                aria-label="Ambient audio volume"
                className="w-full h-1.5 accent-[var(--primary)] cursor-pointer"
              />
            )}
          </Card>

          {/* Distraction Parking Lot */}
          <Card className="space-y-3.5 tone-peach border-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Distraction parking lot
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Drop stray thoughts here and send them to Inbox after the sprint.
              </p>
            </div>

            <form onSubmit={handleAddDistraction} className="flex gap-2">
              <input
                type="text"
                value={distractionInput}
                onChange={(e) => setDistractionInput(e.target.value)}
                placeholder="Park a distracting thought..."
                className="flex-1 h-10 px-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
              />
              <Button type="submit" size="icon" aria-label="Park distraction">
                <Plus className="w-4 h-4" />
              </Button>
            </form>

            <div className="space-y-2 max-h-48 overflow-y-auto soft-scrollbar">
              {distractions.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-4 border border-dashed border-[var(--border-subtle)] rounded-xl">
                  Clear headspace — nothing parked yet.
                </p>
              ) : (
                distractions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 px-3 py-2 text-xs"
                  >
                    <span className="truncate">{item.text}</span>
                    {item.promotedToInbox ? (
                      <Badge tone="mint">In Inbox</Badge>
                    ) : (
                      <button
                        onClick={() => {
                          promoteDistractionToInbox(item.text);
                          setDistractions((prev) =>
                            prev.map((d) =>
                              d.id === item.id ? { ...d, promotedToInbox: true } : d,
                            ),
                          );
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)] cursor-pointer shrink-0"
                      >
                        <Send className="w-3 h-3" /> Inbox
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Session History */}
          <Card className="space-y-2.5 tone-mint border-2">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">Recent sessions</h2>
            {focusHistory.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Finish a sprint to log focus minutes &amp; earn XP.
              </p>
            ) : (
              <div className="space-y-2">
                {focusHistory.slice(0, 4).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 text-xs border-b border-[var(--border-subtle)] pb-2 last:border-b-0"
                  >
                    <span className="font-semibold truncate">{s.taskTitle}</span>
                    <Badge tone="lavender" className="tabular-nums">
                      {s.actualMinutes}m · +{s.xpEarned} XP
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
