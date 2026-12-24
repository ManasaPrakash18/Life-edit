import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_META,
  computeCoachingWindow,
  type CalendarEvent,
  type LifeCategory,
} from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { useLifeWorldStore } from '../stores/useLifeWorldStore';
import { apiRequest } from '../lib/apiClient';
import { Badge, Button, Card, Modal, SectionHeader } from '../components/ui';
import { cn, formatTime12h } from '../lib/utils';

type CalView = 'blocks' | 'week' | 'month' | 'agenda';

const DAY_PARTS: Array<{
  id: string;
  label: string;
  range: string;
  hours: number[];
  tone: 'sky' | 'cream' | 'peach' | 'pink' | 'lavender';
}> = [
  { id: 'early', label: 'Early Morning / Rest', range: '12 AM – 5 AM', hours: [0, 1, 2, 3, 4, 5], tone: 'sky' },
  { id: 'morning', label: 'Morning', range: '6 AM – 11 AM', hours: [6, 7, 8, 9, 10, 11], tone: 'cream' },
  { id: 'afternoon', label: 'Afternoon', range: '12 PM – 4 PM', hours: [12, 13, 14, 15, 16], tone: 'peach' },
  { id: 'evening', label: 'Evening', range: '5 PM – 8 PM', hours: [17, 18, 19, 20], tone: 'pink' },
  { id: 'night', label: 'Night', range: '9 PM – 11 PM', hours: [21, 22, 23], tone: 'lavender' },
];

function addDays(dateStr: string, offset: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

function formatHourLabel(hour24: number): string {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h12}:00 ${period}`;
}

function formatDdMm(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}`;
}

export function CalendarPage() {
  const events = useLifeEditStore((s) => s.calendarEvents);
  const tasks = useLifeEditStore((s) => s.tasks);
  const todayKey = useLifeEditStore((s) => s.todayKey);
  const coachingConfig = useLifeEditStore((s) => s.coachingConfig);
  const addCalendarEvent = useLifeEditStore((s) => s.addCalendarEvent);
  const deleteCalendarEvent = useLifeEditStore((s) => s.deleteCalendarEvent);
  const pushToast = useLifeEditStore((s) => s.pushToast);
  const coachingWindow = computeCoachingWindow(coachingConfig);

  // Live Google Calendar sync state
  const [googleConnected, setGoogleConnected] = React.useState(false);
  const [googleEvents, setGoogleEvents] = React.useState<
    Array<CalendarEvent & { googleEventId?: string; lifeEditId?: string }>
  >([]);
  const [googleCalendars, setGoogleCalendars] = React.useState<
    Array<{ id: string; summary: string; primary: boolean }>
  >([]);
  const [selectedCalendarId, setSelectedCalendarId] = React.useState('primary');
  const [syncingGoogle, setSyncingGoogle] = React.useState(false);
  const [pushingGoogle, setPushingGoogle] = React.useState(false);
  const [lastSyncedAt, setLastSyncedAt] = React.useState<string | null>(null);
  const [lastPushCount, setLastPushCount] = React.useState<number | null>(null);
  const [syncError, setSyncError] = React.useState<string | null>(null);
  const [pushToGoogle, setPushToGoogle] = React.useState(true);
  const syncTasksToGoogle = useLifeWorldStore((s) => s.syncTasksToGoogle);
  const setSyncTasksToGoogle = useLifeWorldStore((s) => s.setSyncTasksToGoogle);
  const didAutoSyncRef = React.useRef(false);

  const pushLocalToGoogle = React.useCallback(
    async (calId = selectedCalendarId, quiet = false) => {
      setPushingGoogle(true);
      setSyncError(null);
      try {
        const state = useLifeEditStore.getState();
        const localCandidates = state.calendarEvents.filter(
          (e) => e.source === 'local' && e.status === 'confirmed' && Boolean(e.endTime),
        );
        // Optional opt-in: include timed tasks when user turns on the toggle!
        const taskCandidates = useLifeWorldStore.getState().syncTasksToGoogle
          ? state.tasks
              .filter((t) => Boolean(t.scheduledStart) && t.status !== 'cancelled' && t.status !== 'completed')
              .map((t) => {
                const start = t.scheduledStart!;
                const [sh, sm] = start.split(':').map(Number);
                const mins = (sh || 0) * 60 + (sm || 0) + (t.estimatedMinutes ?? 30);
                const endH = String(Math.floor(mins / 60) % 24).padStart(2, '0');
                const endM = String(mins % 60).padStart(2, '0');
                return {
                  id: `task-evt-${t.id}`,
                  title: `Task: ${t.title}`,
                  date: t.dailyPriorityDate ?? state.todayKey,
                  startTime: start,
                  endTime: `${endH}:${endM}`,
                  notes: t.nextAction,
                  status: 'confirmed',
                  source: 'local',
                };
              })
          : [];
        const allCandidates = [...localCandidates, ...taskCandidates];
        const res = await apiRequest<{
          createdCount: number;
          skippedCount: number;
          events: Array<CalendarEvent & { googleEventId?: string; lifeEditId?: string }>;
          syncedAt: string;
        }>('/integrations/google/sync-push', {
          method: 'POST',
          body: JSON.stringify({ calendarId: calId, events: allCandidates }),
        });
        setGoogleEvents(res.events);
        setLastSyncedAt(res.syncedAt);
        setLastPushCount(res.createdCount);
        if (!quiet) {
          pushToast(
            res.createdCount > 0
              ? `2-way synced! Pushed ${res.createdCount} event(s) to Google Calendar.`
              : `2-way synced! All ${allCandidates.length} Life Edit item(s) already match Google.`,
            'mint',
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Could not push events to Google Calendar.';
        setSyncError(msg);
        if (!quiet) pushToast(msg, 'peach');
      } finally {
        setPushingGoogle(false);
      }
    },
    [selectedCalendarId, pushToast],
  );

  const handleDeleteEvent = React.useCallback(
    async (evt: { id: string; source?: string; googleEventId?: string }) => {
      if (evt.source === 'google') {
        const gId = evt.googleEventId ?? evt.id.replace(/^google-/, '');
        setGoogleEvents((prev) => prev.filter((x) => x.id !== evt.id));
        try {
          await apiRequest(
            `/integrations/google/events/${encodeURIComponent(gId)}?calendarId=${encodeURIComponent(selectedCalendarId)}`,
            { method: 'DELETE' },
          );
          pushToast('Deleted from Google Calendar.', 'cream');
        } catch (err) {
          pushToast(err instanceof Error ? err.message : 'Google delete failed.', 'peach');
        }
        return;
      }
      deleteCalendarEvent(evt.id);
      const pairedGoogle = googleEvents.find((g) => g.lifeEditId === evt.id);
      if (pairedGoogle && googleConnected) {
        const gId = pairedGoogle.googleEventId ?? pairedGoogle.id.replace(/^google-/, '');
        setGoogleEvents((prev) => prev.filter((x) => x.id !== pairedGoogle.id));
        void apiRequest(
          `/integrations/google/events/${encodeURIComponent(gId)}?calendarId=${encodeURIComponent(selectedCalendarId)}`,
          { method: 'DELETE' },
        ).catch(() => null);
      }
    },
    [deleteCalendarEvent, googleEvents, googleConnected, selectedCalendarId, pushToast],
  );

  const syncGoogleEvents = React.useCallback(
    async (calId = selectedCalendarId, quiet = false) => {
      setSyncingGoogle(true);
      try {
        const res = await apiRequest<{ events: CalendarEvent[]; syncedAt: string }>(
          `/integrations/google/events?calendarId=${encodeURIComponent(calId)}`,
        );
        setGoogleEvents(res.events);
        setLastSyncedAt(res.syncedAt);
        if (!quiet) {
          pushToast(`Synced ${res.events.length} Google Calendar event(s)!`, 'mint');
        }
      } catch (err) {
        if (!quiet) {
          pushToast(
            err instanceof Error ? err.message : 'Google Calendar sync failed.',
            'peach',
          );
        }
      } finally {
        setSyncingGoogle(false);
      }
    },
    [selectedCalendarId, pushToast],
  );

  React.useEffect(() => {
    if (didAutoSyncRef.current) return;
    didAutoSyncRef.current = true;
    void apiRequest<{ connected: boolean }>('/integrations/google/status')
      .then((res) => {
        setGoogleConnected(res.connected);
        if (res.connected) {
          void apiRequest<{
            calendars: Array<{
              id: string;
              summary: string;
              primary: boolean;
              accessRole?: string;
            }>;
          }>('/integrations/google/calendars')
            .then((cRes) => {
              // Keep writable calendars selectable so users never hit read-only Holiday errors
              const writable = cRes.calendars.filter(
                (c) => !c.accessRole || c.accessRole === 'owner' || c.accessRole === 'writer',
              );
              setGoogleCalendars(writable.length > 0 ? writable : cRes.calendars);
            })
            .catch(() => null);
          // True automatic 2-way sync on load: pull Google + push missing confirmed local events!
          void pushLocalToGoogle('primary', true);
        }
      })
      .catch(() => setGoogleConnected(false));
  }, [pushLocalToGoogle]);

  const [view, setView] = React.useState<CalView>('blocks');
  const [selectedDate, setSelectedDate] = React.useState(todayKey);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [date, setDate] = React.useState(todayKey);
  const [startTime, setStartTime] = React.useState('16:00');
  const [endTime, setEndTime] = React.useState('17:00');
  const [category, setCategory] = React.useState<LifeCategory | 'personal'>('career');
  const [recurrence, setRecurrence] = React.useState<'none' | 'daily' | 'weekdays' | 'weekly' | 'custom'>('none');
  const [customDays, setCustomDays] = React.useState<string[]>([]);

  // Zero-duplicate merge between local Life Edit events & Google Calendar events
  const sortedEvents = React.useMemo(() => {
    const localIds = new Set(events.map((e) => e.id));
    const localSigs = new Set(
      events.map((e) => `${e.title.trim().toLowerCase()}|${e.date}|${e.startTime}`),
    );
    const uniqueGoogle = googleEvents.filter((g) => {
      if (g.lifeEditId && localIds.has(g.lifeEditId)) return false;
      const sig = `${g.title.trim().toLowerCase()}|${g.date}|${g.startTime}`;
      if (localSigs.has(sig)) return false;
      return true;
    });
    const combined = [...events, ...uniqueGoogle];
    return combined.sort((a, b) =>
      `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`),
    );
  }, [events, googleEvents]);

  // Merge calendar events + scheduled tasks for the selected day into hourly blocks
  const dayBlocks = React.useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      startTime: string;
      endTime: string | null;
      hour: number;
      category: LifeCategory | 'personal';
      source: 'event' | 'task' | 'coaching' | 'google';
      provisional?: boolean;
      deletable?: boolean;
      googleEventId?: string;
    }> = [];

    for (const evt of sortedEvents.filter((e) => e.date === selectedDate)) {
      const h = Number(evt.startTime.split(':')[0] ?? 0);
      items.push({
        id: evt.id,
        title: evt.title,
        startTime: evt.startTime,
        endTime: evt.endTime,
        hour: Number.isNaN(h) ? 0 : h,
        category: evt.category,
        source:
          evt.source === 'coaching'
            ? 'coaching'
            : evt.source === 'google'
              ? 'google'
              : 'event',
        provisional: evt.status === 'provisional',
        deletable: evt.source === 'local' || evt.source === 'google',
        googleEventId: (evt as { googleEventId?: string }).googleEventId,
      });
    }

    // Show scheduled tasks on today's date (or matching dueDate)
    for (const t of tasks) {
      if (!t.scheduledStart || t.status === 'cancelled') continue;
      const matchesDay =
        t.dailyPriorityDate === selectedDate ||
        (!t.dailyPriorityDate && selectedDate === todayKey);
      if (!matchesDay) continue;
      const h = Number(t.scheduledStart.split(':')[0] ?? 0);
      items.push({
        id: `task-${t.id}`,
        title: t.title,
        startTime: t.scheduledStart,
        endTime: null,
        hour: Number.isNaN(h) ? 0 : h,
        category: t.category,
        source: 'task',
      });
    }
    return items;
  }, [sortedEvents, tasks, selectedDate, todayKey]);

  const dayConflicts = React.useMemo(() => {
    const toMins = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    const pairs: Array<[string, string]> = [];
    for (let i = 0; i < dayBlocks.length; i++) {
      for (let j = i + 1; j < dayBlocks.length; j++) {
        const a = dayBlocks[i];
        const b = dayBlocks[j];
        const aStart = toMins(a.startTime);
        const aEnd = a.endTime ? toMins(a.endTime) : aStart + 60;
        const bStart = toMins(b.startTime);
        const bEnd = b.endTime ? toMins(b.endTime) : bStart + 60;
        if (aStart < bEnd && bStart < aEnd) {
          pairs.push([a.title, b.title]);
        }
      }
    }
    return pairs;
  }, [dayBlocks]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, typeof events>();
    for (const evt of sortedEvents) {
      const list = map.get(evt.date) ?? [];
      list.push(evt);
      map.set(evt.date, list);
    }
    return Array.from(map.entries());
  }, [sortedEvents]);

  const weekDates = React.useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(todayKey, i)),
    [todayKey],
  );
  const monthCells = React.useMemo(
    () => Array.from({ length: 28 }, (_, i) => addDays(todayKey, i)),
    [todayKey],
  );

  const openBlockModal = (hour24?: number) => {
    setDate(selectedDate);
    if (hour24 !== undefined) {
      setStartTime(`${String(hour24).padStart(2, '0')}:00`);
      setEndTime(`${String((hour24 + 1) % 24).padStart(2, '0')}:00`);
    }
    setModalOpen(true);
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const trimmed = title.trim();
    const localBefore = new Set(useLifeEditStore.getState().calendarEvents.map((x) => x.id));
    const recurrenceValue =
      recurrence === 'custom'
        ? customDays.length > 0
          ? `custom:${customDays.join(',')}`
          : undefined
        : recurrence !== 'none'
          ? recurrence
          : undefined;
    addCalendarEvent({
      title: trimmed,
      date,
      startTime,
      endTime: endTime || null,
      category,
      status: 'confirmed',
      ...(recurrenceValue ? { recurrence: recurrenceValue } : {}),
    });
    const newlyCreated = useLifeEditStore
      .getState()
      .calendarEvents.find((x) => !localBefore.has(x.id));

    if (googleConnected && pushToGoogle) {
      try {
        const res = await apiRequest<{
          event: CalendarEvent & { googleEventId?: string; lifeEditId?: string };
        }>('/integrations/google/events', {
          method: 'POST',
          body: JSON.stringify({
            title: trimmed,
            date,
            startTime,
            endTime: endTime || null,
            calendarId: selectedCalendarId,
            lifeEditId: newlyCreated?.id,
          }),
        });
        setGoogleEvents((prev) => [...prev, res.event]);
        pushToast('Saved in Life Edit & synced to Google Calendar!', 'mint');
      } catch (err) {
        pushToast(
          err instanceof Error
            ? `Saved locally, but Google push failed: ${err.message}`
            : 'Saved locally.',
          'peach',
        );
      }
    }
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="24-Hour Time Blocking · Asia/Kolkata"
        title="Calendar"
        description="See all 24 hours broken into parts of the day. Click any empty hour to add a colour-coded time block."
        action={
          <>
            <div className="inline-flex flex-wrap rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-0.5 max-w-full">
              {(
                [
                  { id: 'blocks', label: 'Day' },
                  { id: 'week', label: 'Week' },
                  { id: 'month', label: 'Month' },
                  { id: 'agenda', label: 'Agenda' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  onClick={() => setView(v.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition',
                    view === v.id ? 'tone-cream border border-[var(--ink)]' : 'text-[var(--text-muted)]',
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <Button onClick={() => openBlockModal()}>
              <Plus className="w-4 h-4" /> Block Time
            </Button>
          </>
        }
      />

      {/* Coaching Schedule Guardrail Card */}
      {googleConnected && (
        <Card className="tone-mint border-2 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="cream">⇄ 2-Way Google Sync Active</Badge>
              <span className="font-bold">
                {googleEvents.length} in Google Calendar
                {lastPushCount !== null && lastPushCount > 0 ? ` · pushed ${lastPushCount} new` : ''}
              </span>
              {lastSyncedAt && (
                <span className="opacity-75">
                  · Synced{' '}
                  {new Date(lastSyncedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {googleCalendars.length > 1 && (
                <select
                  value={selectedCalendarId}
                  onChange={(e) => {
                    setSelectedCalendarId(e.target.value);
                    void syncGoogleEvents(e.target.value, false);
                  }}
                  className="h-8 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold"
                >
                  {googleCalendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.summary}
                    </option>
                  ))}
                </select>
              )}
              <Button
                size="sm"
                disabled={pushingGoogle || syncingGoogle}
                onClick={() => void pushLocalToGoogle(selectedCalendarId, false)}
              >
                <RefreshCw
                  className={cn('w-3.5 h-3.5', (pushingGoogle || syncingGoogle) && 'animate-spin')}
                />
                {pushingGoogle || syncingGoogle ? 'Syncing…' : 'Sync 2-Way Now'}
              </Button>
            </div>
          </div>
          {syncError && (
            <p className="rounded-xl border border-[var(--ink)] bg-[var(--peach-bg)] px-3 py-1.5 text-xs font-semibold">
              {syncError}
            </p>
          )}
          <label className="inline-flex items-center gap-2 text-[11px] font-bold cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={syncTasksToGoogle}
              onChange={(e) => {
                setSyncTasksToGoogle(e.target.checked);
                if (e.target.checked) void pushLocalToGoogle(selectedCalendarId, false);
              }}
              className="w-3.5 h-3.5 accent-[var(--primary)]"
            />
            Also include scheduled tasks (with start time) in Google &amp; Apple Calendar sync
          </label>
        </Card>
      )}

      <Card className="tone-sky border-2 border-dashed space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarClock className="w-5 h-5" />
            <h2 className="text-sm font-extrabold">Coaching Class — {coachingConfig.firstDate}</h2>
            <Badge tone={coachingConfig.status === 'provisional' ? 'peach' : 'mint'}>
              <AlertCircle className="w-3 h-3" />
              {coachingConfig.status === 'provisional' ? 'Provisional' : 'Confirmed'}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setSelectedDate(coachingConfig.firstDate);
                setView('blocks');
              }}
            >
              Jump to 11 Jan
            </Button>
            <Link to="/settings">
              <Button size="sm" variant="soft">
                Edit
              </Button>
            </Link>
          </div>
        </div>
        <p className="text-xs opacity-90">
          Starts <strong>{coachingWindow.classStartLabel}</strong> · Leave between{' '}
          <strong>{coachingWindow.departureWindowLabel}</strong> · {coachingWindow.classEndLabel} ·
          Afternoon stays open until duration is confirmed.
        </p>
      </Card>

      {/* 24-Hour Time-Blocking View grouped by Part of Day */}
      {view === 'blocks' && (
        <div className="space-y-5">
          {/* Date Bar */}
          <Card className="tone-cream p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="secondary"
                onClick={() => setSelectedDate(addDays(selectedDate, -1))}
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-extrabold tabular-nums px-2">
                {formatDdMm(selectedDate)} {selectedDate === todayKey ? '· Today' : ''}
              </span>
              <Button
                size="icon"
                variant="secondary"
                onClick={() => setSelectedDate(addDays(selectedDate, 1))}
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setSelectedDate(todayKey)}>
                Today
              </Button>
              <Badge tone="neutral">{dayBlocks.length} blocks</Badge>
            </div>
          </Card>

          {/* Double-Booking Conflict Warning (non-judgemental) */}
          {dayConflicts.length > 0 && (
            <Card className="tone-peach border-2 border-[var(--ink)] p-3.5 flex items-start gap-2.5 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-extrabold">
                  Heads up — {dayConflicts.length} overlapping time block
                  {dayConflicts.length > 1 ? 's' : ''}
                </p>
                {dayConflicts.slice(0, 3).map(([a, b], idx) => (
                  <p key={idx} className="opacity-90">
                    “{a}” overlaps with “{b}”. Slide one to keep breathing room!
                  </p>
                ))}
              </div>
            </Card>
          )}

          {/* 5 Parts of Day spanning full 00:00 → 23:00 */}
          <div className="space-y-4">
            {DAY_PARTS.map((part) => (
              <Card key={part.id} className={cn('p-4 space-y-2.5', `tone-${part.tone}`)}>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-[var(--ink)]/20">
                  <h3 className="text-sm font-extrabold">{part.label}</h3>
                  <Badge tone="neutral">{part.range}</Badge>
                </div>

                <div className="space-y-1.5">
                  {part.hours.map((hour) => {
                    const slotItems = dayBlocks.filter((item) => item.hour === hour);
                    return (
                      <div
                        key={hour}
                        className="flex flex-col sm:flex-row sm:items-stretch gap-2 rounded-xl bg-[var(--bg-surface)]/70 border border-[var(--ink)]/25 p-2"
                      >
                        <div className="w-20 shrink-0 text-[11px] font-extrabold tabular-nums text-[var(--text-secondary)] flex items-center">
                          {formatHourLabel(hour)}
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                          {slotItems.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => openBlockModal(hour)}
                              className="text-left text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--primary)] px-2 py-1 rounded-lg hover:bg-[var(--bg-surface)] transition cursor-pointer"
                            >
                              + Open hour — tap to block
                            </button>
                          ) : (
                            slotItems.map((item) => {
                              const tone =
                                item.category === 'personal'
                                  ? 'cream'
                                  : CATEGORY_META[item.category].tone;
                              return (
                                <div
                                  key={item.id}
                                  className={cn(
                                    'flex items-center justify-between gap-2 rounded-xl border-2 border-[var(--ink)] px-3 py-2 text-xs shadow-[var(--shadow-xs)]',
                                    `tone-${tone}`,
                                    item.provisional && 'border-dashed',
                                  )}
                                >
                                  <div className="min-w-0">
                                    <p className="font-extrabold truncate">{item.title}</p>
                                    <p className="text-[10px] font-semibold opacity-80 tabular-nums">
                                      {formatTime12h(item.startTime)}
                                      {item.endTime ? ` – ${formatTime12h(item.endTime)}` : ''} ·{' '}
                                      {item.source === 'task'
                                        ? 'Scheduled Task'
                                        : item.provisional
                                          ? 'Provisional (end time unknown)'
                                          : 'Time Block'}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <Badge tone="neutral" className="text-[10px]">
                                      {item.source === 'google' ? 'Google' : item.category}
                                    </Badge>
                                    {item.deletable && (
                                      <button
                                        onClick={() =>
                                          void handleDeleteEvent({
                                            id: item.id,
                                            source: item.source,
                                            googleEventId: item.googleEventId,
                                          })
                                        }
                                        className="p-1 rounded hover:bg-black/10 cursor-pointer"
                                        aria-label="Delete block"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {view === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((d) => {
            const list = sortedEvents.filter((e) => e.date === d);
            return (
              <Card
                key={d}
                className={cn(
                  'p-3.5 space-y-2.5 min-h-[240px] flex flex-col',
                  d === todayKey ? 'tone-cream ring-2 ring-[var(--primary)]' : 'tone-sky',
                )}
              >
                <p className="text-xs font-extrabold tabular-nums border-b border-[var(--ink)]/20 pb-1.5">
                  {formatDdMm(d)} {d === todayKey ? '· Today' : ''}
                </p>
                {list.length === 0 ? (
                  <p className="text-[11px] opacity-70">Open</p>
                ) : (
                  list.map((evt) => {
                    const tone = evt.category === 'personal' ? 'cream' : CATEGORY_META[evt.category].tone;
                    return (
                      <div
                        key={evt.id}
                        className={cn('rounded-xl border-2 border-[var(--ink)] p-2 text-[10px]', `tone-${tone}`)}
                      >
                        <p className="font-extrabold tabular-nums">{formatTime12h(evt.startTime)}</p>
                        <p className="font-semibold truncate">{evt.title}</p>
                      </div>
                    );
                  })
                )}
              </Card>
            );
          })}
        </div>
      )}

      {view === 'month' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {monthCells.map((d) => {
            const list = sortedEvents.filter((e) => e.date === d);
            return (
              <button
                key={d}
                onClick={() => {
                  setSelectedDate(d);
                  setView('blocks');
                }}
                className={cn(
                  'rounded-2xl border-2 border-[var(--ink)] p-2.5 min-h-[78px] text-left space-y-1 cursor-pointer',
                  d === todayKey ? 'tone-cream' : 'bg-[var(--bg-surface)]',
                )}
              >
                <p className="text-[10px] font-extrabold tabular-nums">{formatDdMm(d)}</p>
                {list.map((evt) => (
                  <div
                    key={evt.id}
                    className={cn(
                      'rounded-md px-1.5 py-0.5 text-[9px] font-bold truncate border border-[var(--ink)]',
                      evt.status === 'provisional' ? 'border-dashed tone-peach' : 'tone-mint',
                    )}
                    title={evt.title}
                  >
                    {evt.title}
                  </div>
                ))}
              </button>
            );
          })}
        </div>
      )}

      {view === 'agenda' && (
        <div className="space-y-4">
          {grouped.map(([d, dayEvents]) => (
            <div key={d} className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] px-1">
                {d}
              </h3>
              <div className="space-y-2">
                {dayEvents.map((evt) => {
                  const tone = evt.category === 'personal' ? 'cream' : CATEGORY_META[evt.category].tone;
                  return (
                    <Card
                      key={evt.id}
                      className={cn(`tone-${tone}`, evt.status === 'provisional' && 'border-dashed')}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-3">
                          <span className="text-xs font-extrabold tabular-nums w-20 shrink-0 pt-0.5">
                            {formatTime12h(evt.startTime)}
                          </span>
                          <div>
                            <p className="text-sm font-bold">{evt.title}</p>
                            <p className="text-xs opacity-80">
                              {evt.endTime
                                ? `${formatTime12h(evt.startTime)} – ${formatTime12h(evt.endTime)}`
                                : 'End time unknown — day not blocked'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge tone="neutral">{evt.source === 'google' ? 'Google' : evt.category}</Badge>
                          {(evt.source === 'local' || evt.source === 'google') && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() =>
                                void handleDeleteEvent({
                                  id: evt.id,
                                  source: evt.source,
                                  googleEventId: (evt as { googleEventId?: string }).googleEventId,
                                })
                              }
                              aria-label="Delete event"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Time Block">
        <form onSubmit={handleAddEvent} className="space-y-4">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What are you blocking time for?"
            className="w-full h-11 px-4 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm font-medium"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-10 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="h-10 px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as LifeCategory | 'personal')}
            className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
          >
            <option value="personal">Personal</option>
            {Object.values(CATEGORY_META).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={recurrence}
            aria-label="Recurrence"
            onChange={(e) =>
              setRecurrence(
                e.target.value as 'none' | 'daily' | 'weekdays' | 'weekly' | 'custom',
              )
            }
            className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
          >
            <option value="none">Does not repeat</option>
            <option value="daily">Repeats Daily</option>
            <option value="weekdays">Repeats Weekdays (Mon–Fri)</option>
            <option value="weekly">Repeats Weekly</option>
            <option value="custom">Custom (Select Days)</option>
          </select>
          {recurrence === 'custom' && (
            <div className="flex flex-wrap gap-1.5">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                const active = customDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      setCustomDays((prev) =>
                        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
                      )
                    }
                    className={cn(
                      'px-2.5 py-1 rounded-lg border-2 border-[var(--ink)] text-[11px] font-extrabold cursor-pointer transition',
                      active
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-primary)]',
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          )}
          {googleConnected && (
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={pushToGoogle}
                onChange={(e) => setPushToGoogle(e.target.checked)}
                className="w-4 h-4 accent-[var(--primary)]"
              />
              Also add to Google Calendar
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Block</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
