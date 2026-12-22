import type { CoachingConfig } from '../types/index.js';

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatMinutesTo12Hour(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${period}`;
}

export interface CoachingWindowSummary {
  classStartLabel: string;
  classEndLabel: string;
  departureWindowLabel: string;
  prepStartLabel: string;
  isDurationConfirmed: boolean;
  isDaysConfirmed: boolean;
  isCommuteConfirmed: boolean;
}

/**
 * Computes departure and prep windows for the provisional/confirmed Coaching Class.
 * Never fabricates an end time or recurring days when unconfirmed.
 */
export function computeCoachingWindow(config: CoachingConfig): CoachingWindowSummary {
  const startMins = parseTimeToMinutes(config.startTime);
  const classStartLabel = formatMinutesTo12Hour(startMins);
  const classEndLabel = config.endTime ? formatMinutesTo12Hour(parseTimeToMinutes(config.endTime)) : 'End time not confirmed';

  const earliestLeave = startMins - config.commuteMaxMinutes;
  const latestLeave = startMins - config.commuteMinMinutes;

  const isCommuteConfirmed = config.actualCommuteMinutes !== null;
  const departureWindowLabel = isCommuteConfirmed
    ? formatMinutesTo12Hour(startMins - (config.actualCommuteMinutes ?? 45))
    : `${formatMinutesTo12Hour(earliestLeave)} – ${formatMinutesTo12Hour(latestLeave)}`;

  const prepStartMins = isCommuteConfirmed
    ? startMins - (config.actualCommuteMinutes ?? 45) - config.prepBufferMinutes
    : earliestLeave - config.prepBufferMinutes;

  return {
    classStartLabel,
    classEndLabel,
    departureWindowLabel,
    prepStartLabel: formatMinutesTo12Hour(prepStartMins),
    isDurationConfirmed: Boolean(config.endTime),
    isDaysConfirmed: config.daysOfWeek.length > 0 && config.recurrenceConfirmed,
    isCommuteConfirmed,
  };
}

/**
 * Non-punitive XP progression: level strictly grows monotonically from total earned XP.
 */
export interface LevelProgress {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelThreshold: number;
  progressPct: number;
}

export function getLevelTitle(level: number): string {
  const rankTable: Array<{ minLevel: number; title: string }> = [
    { minLevel: 10, title: 'Main Character' },
    { minLevel: 7, title: 'Future Engineer' },
    { minLevel: 5, title: 'Routine Architect' },
    { minLevel: 4, title: 'Focus Wizard' },
    { minLevel: 3, title: 'Steady Climber' },
    { minLevel: 2, title: 'Momentum Builder' },
    { minLevel: 1, title: 'Fresh Chapter' },
  ];
  return rankTable.find((r) => level >= r.minLevel)?.title ?? 'Fresh Chapter';
}

export function calculateLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const xpPerLevel = 200;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const currentLevelXp = safeXp % xpPerLevel;
  const progressPct = Math.round((currentLevelXp / xpPerLevel) * 100);
  return {
    level,
    title: getLevelTitle(level),
    currentLevelXp,
    nextLevelThreshold: xpPerLevel,
    progressPct,
  };
}

export function getLocalDateKey(date: Date = new Date(), timeZone: string = 'Asia/Kolkata'): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function getGreetingForHour(hour24: number): { greeting: string; note: string } {
  if (hour24 < 12) {
    return {
      greeting: 'Good morning',
      note: 'One calm step at a time. Progress beats perfection.',
    };
  }
  if (hour24 < 17) {
    return {
      greeting: 'Good afternoon',
      note: 'No need to catch up on everything — just pick what fits now.',
    };
  }
  if (hour24 < 21) {
    return {
      greeting: 'Good evening',
      note: 'Wind down gently and celebrate whatever moved forward today.',
    };
  }
  return {
    greeting: 'Quiet night',
    note: 'Rest is part of the plan. Park thoughts here and let tomorrow wait.',
  };
}
