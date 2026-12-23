import { describe, expect, it } from 'vitest';
import { calculateLevelProgress, computeCoachingWindow, getLevelTitle } from '../utils/index.js';
import {
  INITIAL_COACHING_CONFIG as SEED_COACHING,
  INITIAL_GOALS_2027,
  INITIAL_QUARTERLY_ROADMAP_2027,
  createInitialTasks,
} from '../constants/seed.js';

describe('computeCoachingWindow', () => {
  it('computes 9:30 AM – 10:00 AM departure window without inventing end time or days', () => {
    const result = computeCoachingWindow(SEED_COACHING);
    expect(result.classStartLabel).toBe('10:30 AM');
    expect(result.classEndLabel).toBe('End time not confirmed');
    expect(result.departureWindowLabel).toBe('9:30 AM – 10:00 AM');
    expect(result.prepStartLabel).toBe('9:00 AM');
    expect(result.isDurationConfirmed).toBe(false);
    expect(result.isDaysConfirmed).toBe(false);
    expect(result.isCommuteConfirmed).toBe(false);
  });

  it('uses exact departure time once actual commute minutes are confirmed', () => {
    const result = computeCoachingWindow({
      ...SEED_COACHING,
      actualCommuteMinutes: 40,
      endTime: '13:00',
      daysOfWeek: [1, 3, 5],
      recurrenceConfirmed: true,
      status: 'confirmed',
    });
    expect(result.departureWindowLabel).toBe('9:50 AM');
    expect(result.prepStartLabel).toBe('9:20 AM');
    expect(result.classEndLabel).toBe('1:00 PM');
    expect(result.isDurationConfirmed).toBe(true);
    expect(result.isDaysConfirmed).toBe(true);
  });
});

describe('calculateLevelProgress (non-punitive)', () => {
  it('never drops below level 1 and clamps negative inputs safely', () => {
    expect(calculateLevelProgress(-50)).toEqual({
      level: 1,
      title: 'Fresh Chapter',
      currentLevelXp: 0,
      nextLevelThreshold: 200,
      progressPct: 0,
    });
  });

  it('computes level, rank title, and progress percentage accurately', () => {
    expect(calculateLevelProgress(250)).toEqual({
      level: 2,
      title: 'Momentum Builder',
      currentLevelXp: 50,
      nextLevelThreshold: 200,
      progressPct: 25,
    });
    expect(getLevelTitle(10)).toBe('Main Character');
  });
});

describe('PG living preference seed', () => {
  it('contains no cooking or meal planning tasks', () => {
    const tasks = createInitialTasks('2026-12-22');
    for (const t of tasks) {
      expect(t.title.toLowerCase()).not.toContain('meal plan');
      expect(t.title.toLowerCase()).not.toContain('plan balanced vegetarian meals');
      expect(t.title.toLowerCase()).not.toContain('cook');
    }
  });
});

describe('2027 Master Plan honesty invariants', () => {
  it('starts every 2027 goal and milestone at 0% with zero invented progress', () => {
    expect(INITIAL_GOALS_2027.length).toBe(10);
    for (const g of INITIAL_GOALS_2027) {
      expect(g.progressPct).toBe(0);
      if (g.metrics) expect(g.metrics.currentValue).toBe(0);
      for (const m of g.milestones) {
        expect(m.progressPct).toBe(0);
        expect(m.status).toBe('not_started');
      }
    }
  });

  it('includes all four 2027 quarters with Q1 as initial focus', () => {
    expect(INITIAL_QUARTERLY_ROADMAP_2027.map((q) => q.id)).toEqual(['Q1', 'Q2', 'Q3', 'Q4']);
    expect(INITIAL_QUARTERLY_ROADMAP_2027.find((q) => q.id === 'Q1')?.isActiveFocus).toBe(true);
  });
});
