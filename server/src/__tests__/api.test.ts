import { describe, expect, it } from 'vitest';
import {
  coachingConfigUpdateSchema,
  createRewardSchema,
  createTaskSchema,
  quickCaptureSchema,
} from '@life-edit/shared';

describe('Phase 3 API Zod schemas', () => {
  it('validates quick capture payloads cleanly', () => {
    const ok = quickCaptureSchema.safeParse({
      title: 'Practice tree traversals',
      captureType: 'task',
      category: 'career',
      energyRequired: 'medium',
    });
    expect(ok.success).toBe(true);
    expect(quickCaptureSchema.safeParse({ title: '   ' }).success).toBe(false);
  });

  it('allows provisional coaching config with null endTime & empty days', () => {
    const parsed = coachingConfigUpdateSchema.safeParse({
      startTime: '10:30',
      endTime: null,
      daysOfWeek: [],
      actualCommuteMinutes: null,
      prepBufferMinutes: 30,
    });
    expect(parsed.success).toBe(true);
  });

  it('enforces non-empty nextAction on tasks and positive XP reward cost', () => {
    expect(
      createTaskSchema.safeParse({
        title: 'Revise DBMS joins',
        nextAction: 'Open 5-minute joins summary',
      }).success,
    ).toBe(true);
    expect(createRewardSchema.safeParse({ title: 'Ice cream', costXp: 10 }).success).toBe(false);
    expect(createRewardSchema.safeParse({ title: 'Ice cream', costXp: 150 }).success).toBe(true);
  });
});
