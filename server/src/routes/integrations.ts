import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { getDbStatus } from '../config/db.js';
import { encryptSecret } from '../config/crypto.js';
import { GoogleIntegrationModel, PushSubscriptionModel, UserModel } from '../models/index.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  fetchGoogleCalendarEvents,
  listGoogleCalendars,
  pushLocalEventsToGoogle,
  updateGoogleCalendarEvent,
} from '../services/googleCalendarService.js';
import {
  getTelegramStatus,
  saveTelegramConfig,
  sendTelegramPing,
} from '../services/telegramService.js';
import { DsaDailyPlanModel } from '../models/index.js';
import { getTodayIstKey } from '../services/dsaEngine.js';
import {
  broadcastRealPush,
  getSubscriptionCount,
  isWebPushConfigured,
  listScheduledPushJobs,
  removePushSubscription,
  savePushSubscription,
  schedulePushNotification,
} from '../services/notificationScheduler.js';

export const integrationsRouter = Router();

const pushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

const scheduleReminderSchema = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(300),
  actionUrl: z.string().default('/'),
  delaySeconds: z.number().int().min(1).max(86400 * 30),
});

integrationsRouter.get('/google/status', async (_req, res) => {
  const configured = Boolean(env.googleClientId && env.googleClientSecret);
  let connected = false;
  if (getDbStatus().status === 'connected') {
    const owner = await UserModel.findOne({ email: 'owner@lifeedit.local' }).select('_id');
    if (owner) {
      const integ = await GoogleIntegrationModel.findOne({ userId: owner._id }).select('status');
      connected = integ?.status === 'connected';
    }
  }
  res.json({
    provider: 'google_calendar',
    configured,
    connected,
    scopes: [
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    appleCalendarCompatibility:
      'Add your synced Google account inside Apple Calendar on iPhone/iPad/Mac. Direct iCloud CalDAV sync is not claimed or enabled.',
  });
});

integrationsRouter.get('/google/auth-url', (_req, res) => {
  if (!env.googleClientId || !env.googleClientSecret) {
    res.status(503).json({
      error: 'Google Calendar OAuth is not configured yet.',
      hint: 'Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env.',
    });
    return;
  }

  const params = new URLSearchParams({
    client_id: env.googleClientId,
    redirect_uri: env.googleRedirectUri,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/calendar.readonly',
    ].join(' '),
  });

  res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
});

integrationsRouter.get('/google/callback', async (req, res) => {
  const code = req.query.code;
  const error = req.query.error;
  if (error) {
    res.status(400).json({ error: `Google OAuth denied: ${String(error)}` });
    return;
  }
  if (!code) {
    res.status(400).json({ error: 'Missing authorization code.' });
    return;
  }
  if (!env.googleClientId || !env.googleClientSecret) {
    res.status(503).json({ error: 'Google OAuth credentials missing on server.' });
    return;
  }
  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: env.googleClientId,
        client_secret: env.googleClientSecret,
        redirect_uri: env.googleRedirectUri,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) {
      res.status(400).json({ error: 'Google token exchange failed. Please reconnect.' });
      return;
    }
    const tokens = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };
    if (!tokens.access_token) {
      res.status(400).json({ error: 'No access token returned by Google.' });
      return;
    }
    // Encrypt tokens immediately; never return plaintext tokens to the browser
    const encryptedAccessToken = encryptSecret(tokens.access_token);
    const encryptedRefreshToken = tokens.refresh_token
      ? encryptSecret(tokens.refresh_token)
      : undefined;
    const tokenExpiry = tokens.expires_in
      ? new Date(Date.now() + tokens.expires_in * 1000)
      : undefined;

    let persisted = false;
    if (getDbStatus().status === 'connected') {
      const owner = await UserModel.findOne({ email: 'owner@lifeedit.local' }).select('_id');
      if (owner) {
        const updateDoc: Record<string, unknown> = {
          encryptedAccessToken,
          tokenExpiry,
          status: 'connected',
        };
        if (encryptedRefreshToken) {
          updateDoc.encryptedRefreshToken = encryptedRefreshToken;
        }
        await GoogleIntegrationModel.updateOne(
          { userId: owner._id },
          { $set: updateDoc },
          { upsert: true },
        );
        persisted = true;
      }
    }

    if (req.accepts('html')) {
      res.redirect(
        `${env.clientOrigin}/settings?google=${persisted ? 'connected' : 'verified'}`,
      );
      return;
    }
    res.json({
      ok: true,
      dbStatus: getDbStatus().status,
      persisted,
      message: persisted
        ? 'Google Calendar connected and encrypted tokens stored securely in MongoDB.'
        : 'OAuth exchange verified! Open the app once with MongoDB connected to persist encrypted tokens.',
    });
  } catch {
    res.status(502).json({ error: 'Could not reach Google OAuth server.' });
  }
});

integrationsRouter.get('/google/calendars', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const calendars = await listGoogleCalendars(req.userId!);
    res.json({ calendars });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Could not fetch Google calendars.',
    });
  }
});

integrationsRouter.get('/google/events', requireAuth, async (req: AuthedRequest, res) => {
  const now = Date.now();
  const timeMin =
    typeof req.query.timeMin === 'string' && req.query.timeMin
      ? req.query.timeMin
      : new Date(now - 7 * 86_400_000).toISOString();
  const timeMax =
    typeof req.query.timeMax === 'string' && req.query.timeMax
      ? req.query.timeMax
      : new Date(now + 60 * 86_400_000).toISOString();
  const calendarId =
    typeof req.query.calendarId === 'string' && req.query.calendarId
      ? req.query.calendarId
      : 'primary';

  try {
    const events = await fetchGoogleCalendarEvents({
      userId: req.userId!,
      calendarId,
      timeMin,
      timeMax,
    });
    res.json({ events, syncedAt: new Date().toISOString() });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Could not sync Google Calendar events.',
    });
  }
});

const createGoogleEventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().default(null),
  notes: z.string().max(1000).optional(),
  calendarId: z.string().optional(),
  lifeEditId: z.string().optional(),
});

const syncPushSchema = z.object({
  calendarId: z.string().optional(),
  events: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().trim().min(1).max(200),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().default(null),
        notes: z.string().max(1000).optional(),
        status: z.string().optional(),
        source: z.string().optional(),
      }),
    )
    .max(100),
});

integrationsRouter.post(
  '/google/events',
  requireAuth,
  validateBody(createGoogleEventSchema),
  async (req: AuthedRequest, res) => {
    try {
      const event = await createGoogleCalendarEvent({
        userId: req.userId!,
        ...req.body,
      });
      res.status(201).json({ event });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not create event in Google Calendar.',
      });
    }
  },
);

integrationsRouter.patch(
  '/google/events/:googleEventId',
  requireAuth,
  validateBody(createGoogleEventSchema),
  async (req: AuthedRequest, res) => {
    try {
      const event = await updateGoogleCalendarEvent({
        userId: req.userId!,
        googleEventId: String(req.params.googleEventId),
        ...req.body,
      });
      res.json({ event });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not update Google event.',
      });
    }
  },
);

integrationsRouter.delete(
  '/google/events/:googleEventId',
  requireAuth,
  async (req: AuthedRequest, res) => {
    const calendarId =
      typeof req.query.calendarId === 'string' && req.query.calendarId
        ? req.query.calendarId
        : 'primary';
    try {
      await deleteGoogleCalendarEvent({
        userId: req.userId!,
        calendarId,
        googleEventId: String(req.params.googleEventId),
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not delete Google event.',
      });
    }
  },
);

integrationsRouter.post(
  '/google/sync-push',
  requireAuth,
  validateBody(syncPushSchema),
  async (req: AuthedRequest, res) => {
    try {
      const result = await pushLocalEventsToGoogle({
        userId: req.userId!,
        calendarId: req.body.calendarId,
        localEvents: req.body.events,
      });
      res.json({ ok: true, ...result, syncedAt: new Date().toISOString() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not push local events to Google Calendar.',
      });
    }
  },
);

integrationsRouter.post('/google/disconnect', requireAuth, async (req: AuthedRequest, res) => {
  await GoogleIntegrationModel.updateOne(
    { userId: req.userId },
    { $set: { status: 'revoked' } },
  );
  res.json({ ok: true });
});

// ======================== REAL WEB PUSH ========================
integrationsRouter.get('/push/status', (_req, res) => {
  const configured = isWebPushConfigured();
  res.json({
    configured,
    vapidPublicKey: configured ? env.vapidPublicKey : null,
    activeSubscriptions: getSubscriptionCount(),
    scheduledCount: listScheduledPushJobs().filter((j) => !j.sent).length,
    iosNote:
      'On iPhone/iPad (iOS 16.4+), install Life Edit to your Home Screen before enabling Web Push notifications.',
  });
});

integrationsRouter.post('/push/subscribe', validateBody(pushSubscriptionSchema), async (req, res) => {
  const count = savePushSubscription(req.body);
  if (getDbStatus().status === 'connected') {
    await PushSubscriptionModel.updateOne(
      { endpoint: req.body.endpoint },
      { $set: { endpoint: req.body.endpoint, keys: req.body.keys } },
      { upsert: true },
    );
  }
  res.status(201).json({ ok: true, activeSubscriptions: count, persistedToDb: getDbStatus().status === 'connected' });
});

integrationsRouter.delete('/push/subscribe', (req, res) => {
  const endpoint = String(req.body?.endpoint ?? '');
  const count = endpoint ? removePushSubscription(endpoint) : getSubscriptionCount();
  res.json({ ok: true, activeSubscriptions: count });
});

integrationsRouter.post('/push/test', async (req, res) => {
  if (!isWebPushConfigured()) {
    res.status(503).json({
      error: 'VAPID keys missing on server.',
      hint: 'Run `npm run generate:vapid -w server` and add VAPID_PUBLIC_KEY & VAPID_PRIVATE_KEY to server/.env.',
    });
    return;
  }
  if (getSubscriptionCount() === 0) {
    res.status(400).json({ error: 'No subscribed device yet. Enable real push first.' });
    return;
  }
  const title = String(req.body?.title ?? 'Life Edit');
  const body = String(req.body?.body ?? 'Real OS Web Push notification is working!');
  const result = await broadcastRealPush({ title, body, actionUrl: '/' });
  res.json({ ok: true, ...result });
});

integrationsRouter.post('/push/schedule', validateBody(scheduleReminderSchema), (req, res) => {
  const { title, body, actionUrl, delaySeconds } = req.body;
  const scheduledForIso = new Date(Date.now() + delaySeconds * 1000).toISOString();
  const job = schedulePushNotification({ title, body, actionUrl, scheduledForIso });
  res.status(201).json({ ok: true, job });
});

// ======================== TELEGRAM BOT REAL PHONE ALERTS ========================
const telegramConfigSchema = z.object({
  botToken: z.string().trim().optional(),
  chatId: z.string().trim().min(1, 'Chat ID is required'),
  enabled: z.boolean().default(true),
  morningDsaEnabled: z.boolean().default(true),
  coachingReminderEnabled: z.boolean().default(true),
  workoutReminderEnabled: z.boolean().default(false),
});

integrationsRouter.get('/telegram/status', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({ configured: false, enabled: false, chatIdMasked: null });
    return;
  }
  const status = await getTelegramStatus(req.userId!);
  res.json(status);
});

integrationsRouter.post(
  '/telegram/config',
  requireAuth,
  validateBody(telegramConfigSchema),
  async (req: AuthedRequest, res) => {
    try {
      const status = await saveTelegramConfig({ userId: req.userId!, ...req.body });
      res.json({ ok: true, status });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not save Telegram config.' });
    }
  },
);

integrationsRouter.post('/telegram/test', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const text =
      typeof req.body?.text === 'string' && req.body.text.trim()
        ? req.body.text.trim()
        : '✨ Life Edit ping! Your real lockscreen Telegram alerts are working.';
    const result = await sendTelegramPing({ userId: req.userId!, text });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Telegram send failed.' });
  }
});

integrationsRouter.post('/telegram/send-dsa', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const todayKey = getTodayIstKey();
    const plan = await DsaDailyPlanModel.findOne({ userId: req.userId, dateKey: todayKey }).lean();
    const lines = plan?.questions?.length
      ? plan.questions.map(
          (q) => `• Q${q.slot}: ${q.title} (${q.difficulty} · ${q.topic})\n  ${q.url}`,
        )
      : ['Open Life Edit → Career OS to load today’s 2 adaptive DSA problems.'];
    const text = `🧠 Good morning! Your 2 DSA problems (${todayKey}):\n\n${lines.join('\n\n')}\n\nProgress over perfection.`;
    const result = await sendTelegramPing({ userId: req.userId!, text });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Could not send DSA digest.' });
  }
});
