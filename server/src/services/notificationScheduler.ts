import webpush, { type PushSubscription } from 'web-push';
import { env } from '../config/env.js';

export interface ScheduledPushJob {
  id: string;
  title: string;
  body: string;
  actionUrl: string;
  scheduledForIso: string;
  sent: boolean;
}

const subscriptions = new Map<string, PushSubscription>();
const scheduledJobs = new Map<string, ScheduledPushJob>();
let vapidConfigured = false;
let timerHandle: NodeJS.Timeout | null = null;

export function configureWebPush(): boolean {
  if (env.vapidPublicKey && env.vapidPrivateKey) {
    webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);
    vapidConfigured = true;
    return true;
  }
  vapidConfigured = false;
  return false;
}

export function isWebPushConfigured(): boolean {
  return vapidConfigured;
}

export function savePushSubscription(sub: PushSubscription): number {
  subscriptions.set(sub.endpoint, sub);
  return subscriptions.size;
}

export function removePushSubscription(endpoint: string): number {
  subscriptions.delete(endpoint);
  return subscriptions.size;
}

export function getSubscriptionCount(): number {
  return subscriptions.size;
}

export function isWithinQuietHours(
  now: Date,
  quietStart: string,
  quietEnd: string,
  timeZone = 'Asia/Kolkata',
): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  const toMins = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const current = toMins(parts);
  const start = toMins(quietStart);
  const end = toMins(quietEnd);
  if (start === end) return false;
  // Wraps midnight (e.g., 22:30 → 07:30)
  return start > end ? current >= start || current < end : current >= start && current < end;
}

export async function broadcastRealPush(payload: {
  title: string;
  body: string;
  actionUrl?: string;
}): Promise<{ delivered: number; failed: number; pruned: number }> {
  if (!vapidConfigured) {
    throw new Error('VAPID keys are not configured. Run npm run generate:vapid -w server.');
  }
  let delivered = 0;
  let failed = 0;
  let pruned = 0;
  const serialized = JSON.stringify({
    title: payload.title,
    body: payload.body,
    actionUrl: payload.actionUrl ?? '/',
  });

  for (const [endpoint, sub] of subscriptions.entries()) {
    try {
      await webpush.sendNotification(sub, serialized);
      delivered += 1;
    } catch (err) {
      failed += 1;
      const statusCode = (err as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        subscriptions.delete(endpoint);
        pruned += 1;
      }
    }
  }
  return { delivered, failed, pruned };
}

export function schedulePushNotification(job: Omit<ScheduledPushJob, 'id' | 'sent'>): ScheduledPushJob {
  const record: ScheduledPushJob = {
    id: `push-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    ...job,
    sent: false,
  };
  scheduledJobs.set(record.id, record);
  return record;
}

export function listScheduledPushJobs(): ScheduledPushJob[] {
  return Array.from(scheduledJobs.values());
}

export function startNotificationScheduler(): void {
  configureWebPush();
  if (timerHandle) return;
  timerHandle = setInterval(() => {
    if (!vapidConfigured || subscriptions.size === 0) return;
    const nowMs = Date.now();
    for (const job of scheduledJobs.values()) {
      if (job.sent) continue;
      if (new Date(job.scheduledForIso).getTime() <= nowMs) {
        job.sent = true;
        void broadcastRealPush({
          title: job.title,
          body: job.body,
          actionUrl: job.actionUrl,
        }).catch(() => {
          // Best-effort delivery; errors handled silently in background tick
        });
      }
    }
  }, 15_000);
}

export function stopNotificationScheduler(): void {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}
