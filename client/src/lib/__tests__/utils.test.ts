import { describe, expect, it } from 'vitest';
import { formatTime12h } from '../utils';

describe('formatTime12h', () => {
  it('formats morning and afternoon times cleanly', () => {
    expect(formatTime12h('10:30')).toBe('10:30 AM');
    expect(formatTime12h('00:15')).toBe('12:15 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('17:45')).toBe('5:45 PM');
  });
});
