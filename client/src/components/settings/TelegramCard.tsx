import React from 'react';
import { Send, Smartphone } from 'lucide-react';
import { apiRequest } from '../../lib/apiClient';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { Badge, Button, Card } from '../ui';

interface TgStatus {
  configured: boolean;
  enabled: boolean;
  chatIdMasked: string | null;
  morningDsaEnabled?: boolean;
  coachingReminderEnabled?: boolean;
  workoutReminderEnabled?: boolean;
}

export function TelegramCard() {
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [status, setStatus] = React.useState<TgStatus>({
    configured: false,
    enabled: false,
    chatIdMasked: null,
  });
  const [botToken, setBotToken] = React.useState('');
  const [chatId, setChatId] = React.useState('');
  const [morningDsa, setMorningDsa] = React.useState(true);
  const [coaching, setCoaching] = React.useState(true);
  const [workout, setWorkout] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    void apiRequest<TgStatus>('/integrations/telegram/status')
      .then((res) => {
        setStatus(res);
        setMorningDsa(res.morningDsaEnabled ?? true);
        setCoaching(res.coachingReminderEnabled ?? true);
        setWorkout(res.workoutReminderEnabled ?? false);
      })
      .catch(() => null);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatId.trim() && !status.configured) {
      pushToast('Enter your Telegram Chat ID.', 'peach');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ status: TgStatus }>('/integrations/telegram/config', {
        method: 'POST',
        body: JSON.stringify({
          botToken: botToken.trim() || undefined,
          chatId: chatId.trim() || '0',
          enabled: true,
          morningDsaEnabled: morningDsa,
          coachingReminderEnabled: coaching,
          workoutReminderEnabled: workout,
        }),
      });
      setStatus(res.status);
      setBotToken('');
      pushToast('Telegram Bot saved securely (AES-256-GCM encrypted)!', 'mint');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not save Telegram settings.', 'peach');
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    try {
      await apiRequest('/integrations/telegram/test', { method: 'POST' });
      pushToast('Sent real lockscreen ping to your Telegram!', 'mint');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Telegram test failed.', 'peach');
    } finally {
      setBusy(false);
    }
  };

  const handleSendDsa = async () => {
    setBusy(true);
    try {
      await apiRequest('/integrations/telegram/send-dsa', { method: 'POST' });
      pushToast('Sent today’s 2 DSA problems to Telegram!', 'mint');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not send DSA digest.', 'peach');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="tone-mint space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4.5 h-4.5" />
          <h2 className="text-base font-extrabold">Telegram Bot (Real Phone Alerts)</h2>
        </div>
        <Badge tone={status.configured ? 'cream' : 'neutral'}>
          {status.configured ? `Connected (${status.chatIdMasked})` : 'Optional Setup'}
        </Badge>
      </div>

      <p className="text-xs opacity-85 leading-relaxed">
        Get instant WhatsApp-style lockscreen pings for morning DSA problems, coaching departure
        (9:30–10:00 AM), and workouts — works on iPhone &amp; Android even before deploying to HTTPS.
        Create a free bot via <strong>@BotFather</strong> in 60 seconds.
      </p>

      <form onSubmit={handleSave} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="password"
            placeholder={status.configured ? 'Bot Token (saved — paste to replace)' : 'Bot Token from @BotFather'}
            value={botToken}
            onChange={(e) => setBotToken(e.target.value)}
            className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <input
            type="text"
            placeholder="Your Telegram Chat ID"
            value={chatId}
            onChange={(e) => setChatId(e.target.value)}
            className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-3 text-xs font-bold">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={morningDsa} onChange={(e) => setMorningDsa(e.target.checked)} />
            Morning 2 DSA problems
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={coaching} onChange={(e) => setCoaching(e.target.checked)} />
            Coaching leave window
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={workout} onChange={(e) => setWorkout(e.target.checked)} />
            Gentle workout nudge
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={busy}>
            Save Bot
          </Button>
          {status.configured && (
            <>
              <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => void handleTest()}>
                <Send className="w-3.5 h-3.5" /> Test Ping
              </Button>
              <Button type="button" size="sm" variant="soft" disabled={busy} onClick={() => void handleSendDsa()}>
                Send Today’s 2 DSA
              </Button>
            </>
          )}
        </div>
      </form>
    </Card>
  );
}
