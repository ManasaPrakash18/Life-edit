import { describe, expect, it } from 'vitest';
import { DSA_TOPICS, VERIFIED_DSA_BANK } from '@life-edit/shared';
import {
  computeNextRevisionSchedule,
  computeTopicMastery,
  selectDailyDsaQuestions,
} from '../services/dsaEngine.js';

describe('Adaptive Daily DSA Engine', () => {
  it('contains 54 verified LeetCode problems spanning all 18 DSA topics', () => {
    expect(DSA_TOPICS.length).toBe(18);
    expect(VERIFIED_DSA_BANK.length).toBe(54);
    for (const p of VERIFIED_DSA_BANK) {
      expect(p.url.startsWith('https://leetcode.com/problems/')).toBe(true);
    }
    const covered = new Set(VERIFIED_DSA_BANK.map((p) => p.topic));
    expect(covered.size).toBe(18);
  });

  it('always selects exactly 2 distinct questions on cold start', () => {
    const picked = selectDailyDsaQuestions({
      todayKey: '2027-01-12',
      attempts: [],
      revisions: [],
    });
    expect(picked.questions.length).toBe(2);
    expect(picked.questions[0].problemId).not.toBe(picked.questions[1].problemId);
    expect(picked.questions[0].reason.length).toBeGreaterThan(10);
  });

  it('targets recent struggle topic (Sliding Window) and steps down difficulty', () => {
    const picked = selectDailyDsaQuestions({
      todayKey: '2027-01-12',
      attempts: [
        {
          id: 'a1',
          dateKey: '2027-01-11',
          problemId: 'sw-longest-substring-no-repeat',
          title: 'Longest Substring Without Repeating Characters',
          platform: 'LeetCode',
          url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
          difficulty: 'Medium',
          topic: 'Sliding Window',
          subtopic: 'Variable window & left pointer shrink',
          reflection: {
            status: 'solved_with_hints',
            whereStuck: 'when to move the left pointer',
            confidence: 2,
            revisionNeeded: 'yes',
            isComplete: true,
            submittedAt: '2027-01-11T12:00:00Z',
          },
          createdAt: '2027-01-11T12:00:00Z',
        },
      ],
      revisions: [],
    });
    expect(picked.questions[0].topic).toBe('Sliding Window');
    expect(picked.questions[0].difficulty).toBe('Easy'); // stepped down!
    expect(picked.questions[0].reason).toContain('left pointer');
  });

  it('surfaces a due spaced revision as Question 2', () => {
    const picked = selectDailyDsaQuestions({
      todayKey: '2027-01-15',
      attempts: [],
      revisions: [
        {
          id: 'r1',
          problemId: 'hash-two-sum',
          title: 'Two Sum',
          topic: 'Hashing',
          url: 'https://leetcode.com/problems/two-sum/',
          difficulty: 'Easy',
          dueDate: '2027-01-14',
          intervalDays: 3,
          resetCount: 0,
          status: 'pending',
          reason: 'Refresh complement lookup.',
        },
      ],
    });
    expect(picked.questions[1].problemId).toBe('hash-two-sum');
    expect(picked.questions[1].isRevision).toBe(true);
  });

  it('resets spaced revision interval to 1 day on struggle and increments resetCount', () => {
    const sched = computeNextRevisionSchedule({
      reflection: {
        status: 'could_not_solve',
        confidence: 1,
        isComplete: true,
        submittedAt: '2027-01-15T10:00:00Z',
      },
      currentIntervalDays: 7,
      currentResetCount: 1,
      baseDateKey: '2027-01-15',
    });
    expect(sched.intervalDays).toBe(1);
    expect(sched.resetCount).toBe(2);
    expect(sched.dueDate).toBe('2027-01-16');
  });

  it('weighs independence and confidence in topic mastery (not raw count alone)', () => {
    const mastery = computeTopicMastery(
      [
        {
          id: 'm1',
          dateKey: '2027-01-10',
          problemId: 'arr-best-time-stock',
          title: 'Best Time to Buy and Sell Stock',
          platform: 'LeetCode',
          url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/',
          difficulty: 'Easy',
          topic: 'Arrays and Strings',
          subtopic: 'Running min',
          reflection: {
            status: 'solved_independently',
            confidence: 5,
            isComplete: true,
            submittedAt: '2027-01-10T10:00:00Z',
          },
          createdAt: '2027-01-10T10:00:00Z',
        },
        {
          id: 'm2',
          dateKey: '2027-01-10',
          problemId: 'hash-two-sum',
          title: 'Two Sum',
          platform: 'LeetCode',
          url: 'https://leetcode.com/problems/two-sum/',
          difficulty: 'Easy',
          topic: 'Hashing',
          subtopic: 'Map',
          reflection: {
            status: 'could_not_solve',
            confidence: 1,
            isComplete: true,
            submittedAt: '2027-01-10T10:00:00Z',
          },
          createdAt: '2027-01-10T10:00:00Z',
        },
      ],
      [],
      '2027-01-11',
    );
    expect(mastery.length).toBe(18);
    const arrays = mastery.find((t) => t.topic === 'Arrays and Strings')!;
    const hashing = mastery.find((t) => t.topic === 'Hashing')!;
    expect(arrays.masteryScore).toBeGreaterThan(hashing.masteryScore);
  });
});
