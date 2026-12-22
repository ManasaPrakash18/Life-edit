import { env } from '../config/env.js';
import { decryptSecret, encryptSecret } from '../config/crypto.js';
import { GoogleIntegrationModel } from '../models/index.js';
import type { CalendarEvent } from '@life-edit/shared';

interface GoogleEventResource {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  status?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  extendedProperties?: {
    private?: {
      lifeEditId?: string;
    };
  };
}

export interface SyncedCalendarEvent extends CalendarEvent {
  googleEventId?: string;
  lifeEditId?: string;
}

function toIstDateAndTime(isoDateTime: string): { date: string; time: string } {
  const dt = new Date(isoDateTime);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dt);

  const y = parts.find((p) => p.type === 'year')?.value ?? '2027';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  let hh = parts.find((p) => p.type === 'hour')?.value ?? '09';
  if (hh === '24') hh = '00';
  const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

function buildGoogleEventBody(input: {
  title: string;
  date: string;
  startTime: string;
  endTime: string | null;
  notes?: string;
  lifeEditId?: string;
}) {
  const startIso = `${input.date}T${input.startTime}:00+05:30`;
  const [sh, sm] = input.startTime.split(':').map(Number);
  const endHhMm =
    input.endTime ??
    `${String(((sh || 0) + 1) % 24).padStart(2, '0')}:${String(sm || 0).padStart(2, '0')}`;
  const endIso = `${input.date}T${endHhMm}:00+05:30`;

  return {
    endHhMm,
    body: {
      summary: input.title,
      description: input.notes ?? 'Synced from Life Edit',
      start: { dateTime: startIso, timeZone: 'Asia/Kolkata' },
      end: { dateTime: endIso, timeZone: 'Asia/Kolkata' },
      ...(input.lifeEditId
        ? { extendedProperties: { private: { lifeEditId: input.lifeEditId } } }
        : {}),
    },
  };
}

export async function getValidGoogleAccessToken(userId: string): Promise<string> {
  const integ = await GoogleIntegrationModel.findOne({ userId });
  if (!integ || integ.status === 'revoked') {
    throw new Error('Google Calendar is not connected.');
  }

  const expiresSoon =
    !integ.tokenExpiry || integ.tokenExpiry.getTime() <= Date.now() + 60_000;

  if (!expiresSoon) {
    return decryptSecret(integ.encryptedAccessToken);
  }

  if (!integ.encryptedRefreshToken) {
    integ.status = 'needs_reauth';
    await integ.save();
    throw new Error('Google token expired. Please reconnect in Settings.');
  }

  const refreshToken = decryptSecret(integ.encryptedRefreshToken);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    integ.status = 'needs_reauth';
    await integ.save();
    throw new Error('Google permission expired or was revoked. Please reconnect in Settings.');
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error('Google did not return a refreshed access token.');
  }

  integ.encryptedAccessToken = encryptSecret(data.access_token);
  integ.tokenExpiry = new Date(Date.now() + (data.expires_in ?? 3600) * 1000);
  integ.status = 'connected';
  await integ.save();
  return data.access_token;
}

export async function listGoogleCalendars(userId: string) {
  const accessToken = await getValidGoogleAccessToken(userId);
  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList',
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar list failed (${res.status}): ${errText.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    items?: Array<{
      id: string;
      summary?: string;
      primary?: boolean;
      accessRole?: string;
    }>;
  };
  return (data.items ?? []).map((c) => ({
    id: c.id,
    summary: c.summary ?? 'Untitled Calendar',
    primary: Boolean(c.primary),
    accessRole: c.accessRole ?? 'reader',
  }));
}

export async function fetchGoogleCalendarEvents(input: {
  userId: string;
  calendarId?: string;
  timeMin: string;
  timeMax: string;
}): Promise<SyncedCalendarEvent[]> {
  const accessToken = await getValidGoogleAccessToken(input.userId);
  const calId = encodeURIComponent(input.calendarId || 'primary');
  const params = new URLSearchParams({
    timeMin: input.timeMin,
    timeMax: input.timeMax,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?${params.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar sync failed (${res.status}): ${errText.slice(0, 160)}`);
  }

  const data = (await res.json()) as { items?: GoogleEventResource[] };
  const events: SyncedCalendarEvent[] = [];

  for (const item of data.items ?? []) {
    if (item.status === 'cancelled') continue;
    let date = '';
    let startTime = '09:00';
    let endTime: string | null = null;

    if (item.start?.dateTime) {
      const startIst = toIstDateAndTime(item.start.dateTime);
      date = startIst.date;
      startTime = startIst.time;
      if (item.end?.dateTime) {
        endTime = toIstDateAndTime(item.end.dateTime).time;
      }
    } else if (item.start?.date) {
      date = item.start.date;
      startTime = '08:00';
      endTime = '09:00';
    } else {
      continue;
    }

    events.push({
      id: `google-${item.id}`,
      googleEventId: item.id,
      lifeEditId: item.extendedProperties?.private?.lifeEditId,
      title: item.summary?.trim() || '(No title)',
      date,
      startTime,
      endTime,
      category: 'personal',
      source: 'google',
      status: 'confirmed',
      location: item.location,
      notes: item.description,
    });
  }

  return events;
}

export async function createGoogleCalendarEvent(input: {
  userId: string;
  calendarId?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string | null;
  notes?: string;
  lifeEditId?: string;
}): Promise<SyncedCalendarEvent> {
  const accessToken = await getValidGoogleAccessToken(input.userId);
  const calId = encodeURIComponent(input.calendarId || 'primary');
  const { endHhMm, body } = buildGoogleEventBody(input);

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calId}/events`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not create event in Google Calendar (${res.status}): ${errText.slice(0, 140)}`);
  }

  const created = (await res.json()) as GoogleEventResource;
  return {
    id: `google-${created.id}`,
    googleEventId: created.id,
    lifeEditId: input.lifeEditId,
    title: created.summary ?? input.title,
    date: input.date,
    startTime: input.startTime,
    endTime: endHhMm,
    category: 'personal',
    source: 'google',
    status: 'confirmed',
    notes: input.notes,
  };
}

export async function updateGoogleCalendarEvent(input: {
  userId: string;
  calendarId?: string;
  googleEventId: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string | null;
  notes?: string;
}): Promise<SyncedCalendarEvent> {
  const accessToken = await getValidGoogleAccessToken(input.userId);
  const calId = encodeURIComponent(input.calendarId || 'primary');
  const evtId = encodeURIComponent(input.googleEventId);
  const { endHhMm, body } = buildGoogleEventBody(input);

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calId}/events/${evtId}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Could not update Google event (${res.status}): ${errText.slice(0, 140)}`);
  }

  const updated = (await res.json()) as GoogleEventResource;
  return {
    id: `google-${updated.id}`,
    googleEventId: updated.id,
    title: updated.summary ?? input.title,
    date: input.date,
    startTime: input.startTime,
    endTime: endHhMm,
    category: 'personal',
    source: 'google',
    status: 'confirmed',
    notes: input.notes,
  };
}

export async function deleteGoogleCalendarEvent(input: {
  userId: string;
  calendarId?: string;
  googleEventId: string;
}): Promise<void> {
  const accessToken = await getValidGoogleAccessToken(input.userId);
  const calId = encodeURIComponent(input.calendarId || 'primary');
  const evtId = encodeURIComponent(input.googleEventId);

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calId}/events/${evtId}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!res.ok && res.status !== 404 && res.status !== 410) {
    const errText = await res.text();
    throw new Error(`Could not delete Google event (${res.status}): ${errText.slice(0, 140)}`);
  }
}

/**
 * Idempotent push of local confirmed Life Edit events → Google Calendar.
 * Deduplicates by private `lifeEditId` AND `(title|date|startTime)` signature.
 */
export async function pushLocalEventsToGoogle(input: {
  userId: string;
  calendarId?: string;
  localEvents: Array<{
    id: string;
    title: string;
    date: string;
    startTime: string;
    endTime: string | null;
    notes?: string;
    status?: string;
    source?: string;
  }>;
}): Promise<{
  createdCount: number;
  skippedCount: number;
  events: SyncedCalendarEvent[];
}> {
  const calId = input.calendarId || 'primary';
  const now = Date.now();
  const existing = await fetchGoogleCalendarEvents({
    userId: input.userId,
    calendarId: calId,
    timeMin: new Date(now - 30 * 86_400_000).toISOString(),
    timeMax: new Date(now + 180 * 86_400_000).toISOString(),
  });

  const existingByLifeEditId = new Set(
    existing.map((e) => e.lifeEditId).filter((v): v is string => Boolean(v)),
  );
  const existingSignatures = new Set(
    existing.map((e) => `${e.title.trim().toLowerCase()}|${e.date}|${e.startTime}`),
  );

  let createdCount = 0;
  let skippedCount = 0;
  const pushed: SyncedCalendarEvent[] = [];

  for (const evt of input.localEvents) {
    // Respect product rule: never invent unknown durations for provisional events
    if (evt.status === 'provisional' || !evt.endTime || evt.source === 'google') {
      skippedCount++;
      continue;
    }
    const sig = `${evt.title.trim().toLowerCase()}|${evt.date}|${evt.startTime}`;
    if (existingByLifeEditId.has(evt.id) || existingSignatures.has(sig)) {
      skippedCount++;
      continue;
    }

    const created = await createGoogleCalendarEvent({
      userId: input.userId,
      calendarId: calId,
      title: evt.title,
      date: evt.date,
      startTime: evt.startTime,
      endTime: evt.endTime,
      notes: evt.notes,
      lifeEditId: evt.id,
    });
    pushed.push(created);
    existingByLifeEditId.add(evt.id);
    existingSignatures.add(sig);
    createdCount++;
  }

  return {
    createdCount,
    skippedCount,
    events: [...existing, ...pushed],
  };
}
