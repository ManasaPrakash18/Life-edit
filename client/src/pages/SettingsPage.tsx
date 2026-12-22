import React from 'react';
import {
  Bell,
  Calendar,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { computeCoachingWindow } from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { apiRequest, checkServerHealth, type ServerHealth } from '../lib/apiClient';
import { sendTestRealNotification, subscribeRealWebPush } from '../lib/pushClient';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { TelegramCard } from '../components/settings/TelegramCard';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function SettingsPage() {
  const theme = useLifeEditStore((s) => s.theme);
  const toggleTheme = useLifeEditStore((s) => s.toggleTheme);
  const coachingConfig = useLifeEditStore((s) => s.coachingConfig);
  const updateCoachingConfig = useLifeEditStore((s) => s.updateCoachingConfig);
  const quietHours = useLifeEditStore((s) => s.quietHours);
  const updateQuietHours = useLifeEditStore((s) => s.updateQuietHours);
  const resetPreviewData = useLifeEditStore((s) => s.resetPreviewData);
  const resetXpToZero = useLifeEditStore((s) => s.resetXpToZero);
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [startTime, setStartTime] = React.useState(coachingConfig.startTime);
  const [endTime, setEndTime] = React.useState(coachingConfig.endTime ?? '');
  const [actualCommute, setActualCommute] = React.useState(
    coachingConfig.actualCommuteMinutes ? String(coachingConfig.actualCommuteMinutes) : '',
  );
  const [daysOfWeek, setDaysOfWeek] = React.useState<number[]>(coachingConfig.daysOfWeek);
  const [notifPermission, setNotifPermission] = React.useState<NotificationPermission | 'unsupported'>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [health, setHealth] = React.useState<ServerHealth | null>(null);
  const [googleConnected, setGoogleConnected] = React.useState(false);
  const [backupSummary, setBackupSummary] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleExportBackup = async () => {
    try {
      let payload: unknown;
      try {
        payload = await apiRequest('/backup/export');
      } catch {
        // Fallback: export full local browser state safely
        const state = useLifeEditStore.getState();
        payload = {
          schemaVersion: 'life-edit-backup-v1',
          exportedAt: new Date().toISOString(),
          source: 'local-browser',
          data: {
            goals: state.goals,
            tasks: state.tasks,
            habits: state.habits,
            calendarEvents: state.calendarEvents,
            coachingConfig: state.coachingConfig,
            xpEvents: state.xpEvents,
            rewards: state.rewards,
            bucketItems: state.bucketItems,
            focusHistory: state.focusHistory,
          },
        };
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `life-edit-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast('Backup JSON downloaded!', 'mint');
    } catch {
      pushToast('Could not create backup file.', 'peach');
    }
  };

  const handleImportCheck = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { schemaVersion?: string; data?: Record<string, unknown> };
      if (parsed.schemaVersion !== 'life-edit-backup-v1' || !parsed.data) {
        pushToast('That file does not look like a Life Edit backup.', 'peach');
        return;
      }
      const counts = Object.entries(parsed.data)
        .filter(([, v]) => Array.isArray(v))
        .map(([k, v]) => `${k}: ${(v as unknown[]).length}`)
        .join(', ');
      setBackupSummary(`Valid backup verified (${counts}).`);
      pushToast('Backup verified safely!', 'mint');
    } catch {
      pushToast('Could not read JSON backup file.', 'peach');
    }
  };

  React.useEffect(() => {
    void checkServerHealth().then(setHealth);
    void apiRequest<{ connected: boolean }>('/integrations/google/status')
      .then((res) => setGoogleConnected(res.connected))
      .catch(() => setGoogleConnected(false));
    const params = new URLSearchParams(window.location.search);
    const googleFlag = params.get('google');
    if (googleFlag === 'connected' || googleFlag === 'verified') {
      setGoogleConnected(true);
      pushToast(
        googleFlag === 'connected'
          ? 'Google Calendar connected and saved securely!'
          : 'Google OAuth verified!',
        'mint',
      );
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [pushToast]);

  const windowInfo = computeCoachingWindow({
    ...coachingConfig,
    startTime,
    endTime: endTime || null,
    actualCommuteMinutes: actualCommute ? Number(actualCommute) : null,
    daysOfWeek,
    recurrenceConfirmed: daysOfWeek.length > 0 && Boolean(endTime),
  });

  const toggleDay = (d: number) => {
    setDaysOfWeek((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const handleSaveCoaching = (e: React.FormEvent) => {
    e.preventDefault();
    updateCoachingConfig({
      startTime,
      endTime: endTime || null,
      actualCommuteMinutes: actualCommute ? Number(actualCommute) : null,
      daysOfWeek,
      recurrenceConfirmed: Boolean(endTime) && daysOfWeek.length > 0,
    });
  };

  const handleTurnOnReminders = async () => {
    try {
      const res = await subscribeRealWebPush();
      setNotifPermission(res.permission);
      pushToast(res.permission === 'granted' ? 'Reminders turned on!' : 'Reminders stay off.', 'mint');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not turn on reminders.', 'peach');
    }
  };

  const handleTestAlert = async () => {
    try {
      await sendTestRealNotification('Life Edit', 'Your gentle reminder is working!');
      pushToast('Sent a test alert to your device!', 'mint');
    } catch {
      pushToast('Turn on reminders first, then try again.', 'peach');
    }
  };

  const handleConnectGoogle = async () => {
    try {
      const { url } = await apiRequest<{ url: string }>('/integrations/google/auth-url');
      window.location.href = url;
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Google Calendar is not ready to connect right now.',
        'peach',
      );
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <SectionHeader
        title="Settings"
        description="Simple controls for your theme, coaching class, reminders, and calendar."
      />

      {/* 1. Theme */}
      <Card className="tone-cream flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold">1. Look &amp; Feel</h2>
          <p className="text-xs opacity-80">
            Currently using {theme === 'light' ? 'Warm Cream (Day)' : 'Calm Dark (Night)'}.
          </p>
        </div>
        <Button variant="secondary" onClick={toggleTheme}>
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          {theme === 'light' ? 'Switch to Dark' : 'Switch to Light'}
        </Button>
      </Card>

      {/* 2. Coaching Class */}
      <Card className="tone-peach space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5" />
            <h2 className="text-base font-extrabold">2. Coaching Class</h2>
          </div>
          <Badge tone="neutral">
            {coachingConfig.status === 'provisional' ? 'Waiting for final timings' : 'Confirmed'}
          </Badge>
        </div>

        <p className="text-xs opacity-85">
          Starts <strong>11 Jan 2027</strong>. Leave end time and days blank until you know them.
        </p>

        <form onSubmit={handleSaveCoaching} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold mb-1 opacity-80">Class starts</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1 opacity-80">Class ends (optional)</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold mb-1 opacity-80">Travel time (minutes)</label>
              <input
                type="number"
                min={5}
                max={180}
                placeholder="30–60"
                value={actualCommute}
                onChange={(e) => setActualCommute(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DAY_LABELS.map((label, idx) => {
              const active = daysOfWeek.includes(idx);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleDay(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 border-[var(--ink)] cursor-pointer transition ${
                    active ? 'bg-[var(--primary)] text-[var(--primary-contrast)]' : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs font-semibold opacity-90">
              Leave home: <strong>{windowInfo.departureWindowLabel}</strong>
            </span>
            <Button type="submit" size="sm">
              Save Coaching Class
            </Button>
          </div>
        </form>
      </Card>

      {/* 3. Reminders */}
      <Card className="tone-sky space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            <h2 className="text-base font-extrabold">3. Reminders &amp; Quiet Hours</h2>
          </div>
          <Badge tone={notifPermission === 'granted' ? 'mint' : 'neutral'}>
            {notifPermission === 'granted' ? 'On' : 'Off'}
          </Badge>
        </div>

        <p className="text-xs opacity-85 leading-relaxed">
          No alerts will buzz during your quiet hours. For phone lockscreen alerts later, add Life
          Edit to your phone’s Home Screen after putting it online.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold mb-1 opacity-80">Sleep / quiet from</label>
            <input
              type="time"
              value={quietHours.start}
              onChange={(e) => updateQuietHours({ start: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1 opacity-80">Until morning</label>
            <input
              type="time"
              value={quietHours.end}
              onChange={(e) => updateQuietHours({ end: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={handleTurnOnReminders}>
            {notifPermission === 'granted' ? 'Reminders On' : 'Turn On Reminders'}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handleTestAlert}
            disabled={notifPermission !== 'granted'}
          >
            Send Test Alert
          </Button>
        </div>
      </Card>

      {/* 4. Google Calendar */}
      <TelegramCard />

      <Card className="tone-lavender flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar className="w-4.5 h-4.5" />
            <h2 className="text-base font-extrabold">4. Google Calendar (2-Way Sync)</h2>
            <Badge tone={googleConnected ? 'mint' : 'neutral'}>
              {googleConnected ? '⇄ Connected' : 'Not connected'}
            </Badge>
          </div>
          <p className="text-xs opacity-85">
            {googleConnected
              ? 'Confirmed Life Edit blocks push to Google and Google events pull back automatically. Add the same Google account in Apple Calendar for iPhone/Mac.'
              : 'Connect once for 2-way sync — add the same Google account in Apple Calendar to see events on iPhone too.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {googleConnected && (
            <Button
              size="sm"
              onClick={async () => {
                try {
                  const localCandidates = useLifeEditStore
                    .getState()
                    .calendarEvents.filter(
                      (e) => e.source === 'local' && e.status === 'confirmed' && Boolean(e.endTime),
                    );
                  const res = await apiRequest<{ createdCount: number; events: unknown[] }>(
                    '/integrations/google/sync-push',
                    {
                      method: 'POST',
                      body: JSON.stringify({ calendarId: 'primary', events: localCandidates }),
                    },
                  );
                  pushToast(
                    res.createdCount > 0
                      ? `2-way synced! Pushed ${res.createdCount} event(s) to Google.`
                      : `All ${localCandidates.length} Life Edit event(s) are already in Google.`,
                    'mint',
                  );
                } catch (err) {
                  pushToast(
                    err instanceof Error ? err.message : '2-way sync failed.',
                    'peach',
                  );
                }
              }}
            >
              Sync 2-Way Now
            </Button>
          )}
          <Link to="/calendar">
            <Button size="sm" variant="secondary">
              Open Calendar
            </Button>
          </Link>
          <Button size="sm" variant="ghost" onClick={handleConnectGoogle}>
            {googleConnected ? 'Reconnect' : 'Connect Google'}
          </Button>
        </div>
      </Card>

      {/* 5. Backup & Data */}
      <Card className="tone-mint space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">5. Data Backup (JSON)</h2>
            <p className="text-xs opacity-85">
              Download your personal Life Edit snapshot anytime (excludes passwords &amp; API keys).
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button size="sm" onClick={() => void handleExportBackup()}>
              <Download className="w-3.5 h-3.5" /> Export Backup
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" /> Verify Backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                void handleImportCheck(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>
        {backupSummary && (
          <p className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold">
            {backupSummary}
          </p>
        )}
      </Card>

      {/* 6. Start Fresh */}
      <Card className="tone-pink flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-extrabold">6. Reset Starter Data &amp; XP</h2>
          <p className="text-xs opacity-85">Reset XP to 0 (Lv.1) or restore starter tasks &amp; goals.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={resetXpToZero}>
            Reset XP to 0
          </Button>
          <Button variant="secondary" size="sm" onClick={resetPreviewData}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset All
          </Button>
        </div>
      </Card>

      {/* Collapsed Advanced Info (keeps page super clean!) */}
      <div className="pt-1">
        <button
          onClick={() => setShowAdvanced((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          Advanced / Developer Info
        </button>

        {showAdvanced && (
          <Card className="tone-mint mt-2 space-y-2 text-xs">
            <p>
              <strong>Mode:</strong> Personal single-user (no login required). Optional multi-user{' '}
              <Link to="/auth" className="underline font-bold">
                /auth page
              </Link>
              .
            </p>
            <p>
              <strong>Database:</strong>{' '}
              {health?.database.status === 'connected' ? 'Connected to MongoDB Atlas' : 'Local browser mode'}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
