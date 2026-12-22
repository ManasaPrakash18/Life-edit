import { describe, expect, it } from 'vitest';
import { isWithinQuietHours } from '../services/notificationScheduler.js';

describe('isWithinQuietHours (Asia/Kolkata)', () => {
  it('handles overnight quiet window wrapping midnight (22:30 → 07:30)', () => {
    // 23:00 IST = 17:30 UTC
    expect(isWithinQuietHours(new Date('2026-12-22T17:30:00Z'), '22:30', '07:30')).toBe(true);
    // 06:00 IST = 00:30 UTC
    expect(isWithinQuietHours(new Date('2026-12-22T00:30:00Z'), '22:30', '07:30')).toBe(true);
    // 10:30 IST = 05:00 UTC
    expect(isWithinQuietHours(new Date('2026-12-22T05:00:00Z'), '22:30', '07:30')).toBe(false);
  });
});
