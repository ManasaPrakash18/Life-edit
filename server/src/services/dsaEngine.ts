import {
  DSA_TOPICS,
  VERIFIED_DSA_BANK,
  type DsaAssignedQuestion,
  type DsaAttemptRecord,
  type DsaDailySummary,
  type DsaProblemSeed,
  type DsaReflection,
  type DsaRevisionItem,
  type DsaTopicMastery,
} from '@life-edit/shared';
import { env } from '../config/env.js';

export function getTodayIstKey(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2027';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

const INTERVAL_LADDER = [1, 3, 7, 14, 30] as const;

/**
 * Computes the next spaced revision interval (1 → 3 → 7 → 14 → 30 days)
 * strictly from independence, confidence, and explicit revision request.
 */
export function computeNextRevisionSchedule(input: {
  reflection: DsaReflection;
  currentIntervalDays?: number;
  currentResetCount?: number;
  baseDateKey: string;
}): {
  shouldSchedule: boolean;
  intervalDays: number;
  resetCount: number;
  dueDate: string;
  reason: string;
} {
  const { reflection } = input;
  const status = reflection.status;
  const confidence = reflection.confidence ?? 3;
  const prevInterval = input.currentIntervalDays ?? 0;
  const prevResets = input.currentResetCount ?? 0;

  const struggledHard =
    status === 'could_not_solve' ||
    status === 'partially_solved' ||
    status === 'solved_after_approach' ||
    reflection.helpNeeded === 'editorial' ||
    confidence <= 2;

  if (struggledHard || reflection.revisionNeeded === 'yes') {
    const reset = struggledHard && prevInterval >= 3 ? prevResets + 1 : prevResets;
    return {
      shouldSchedule: true,
      intervalDays: 1,
      resetCount: reset,
      dueDate: addDaysToDateKey(input.baseDateKey, 1),
      reason: struggledHard
        ? 'Needs a gentle recall pass after needing extra support or low confidence.'
        : 'Marked explicitly for revision.',
    };
  }

  if (status === 'solved_with_hints' || confidence === 3 || reflection.revisionNeeded === 'not_sure') {
    const next = prevInterval >= 3 ? 7 : 3;
    return {
      shouldSchedule: true,
      intervalDays: next,
      resetCount: prevResets,
      dueDate: addDaysToDateKey(input.baseDateKey, next),
      reason: 'Solved with partial hints — check retention in a few days.',
    };
  }

  if (status === 'solved_independently' && confidence >= 4) {
    if (prevInterval === 0 && reflection.revisionNeeded === 'no') {
      return {
        shouldSchedule: false,
        intervalDays: 14,
        resetCount: prevResets,
        dueDate: addDaysToDateKey(input.baseDateKey, 14),
        reason: 'Solved independently with strong confidence.',
      };
    }
    const currentIdx = INTERVAL_LADDER.findIndex((n) => n >= prevInterval);
    const nextIdx = Math.min(INTERVAL_LADDER.length - 1, currentIdx === -1 ? 2 : currentIdx + 1);
    const nextInterval = INTERVAL_LADDER[nextIdx];
    return {
      shouldSchedule: true,
      intervalDays: nextInterval,
      resetCount: prevResets,
      dueDate: addDaysToDateKey(input.baseDateKey, nextInterval),
      reason: 'Strong recall — extending spaced revision interval.',
    };
  }

  return {
    shouldSchedule: false,
    intervalDays: 3,
    resetCount: prevResets,
    dueDate: addDaysToDateKey(input.baseDateKey, 3),
    reason: 'Partial reflection saved.',
  };
}

/**
 * Weighted topic mastery across ALL 18 DSA topics.
 * Never calculated from problem count alone — weighs independence, confidence,
 * spaced-revision resets, and recent coverage.
 */
export function computeTopicMastery(
  attempts: DsaAttemptRecord[],
  revisions: DsaRevisionItem[],
  todayKey: string,
): DsaTopicMastery[] {
  return DSA_TOPICS.map((topic) => {
    const topicAttempts = attempts
      .filter((a) => a.topic === topic)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const topicRevs = revisions.filter((r) => r.topic === topic);
    const revisionsDue = topicRevs.filter(
      (r) => r.status === 'pending' && r.dueDate <= todayKey,
    ).length;

    if (topicAttempts.length === 0) {
      return {
        topic,
        attempted: 0,
        solvedIndependently: 0,
        recentConfidence: null,
        commonMistakes: [],
        revisionsDue,
        masteryScore: 0,
        masteryLabel: 'Unexplored',
      };
    }

    const solvedIndependently = topicAttempts.filter(
      (a) => a.reflection.status === 'solved_independently',
    ).length;
    const independenceRatio = solvedIndependently / topicAttempts.length;

    const confValues = topicAttempts
      .slice(0, 5)
      .map((a) => a.reflection.confidence)
      .filter((c): c is number => typeof c === 'number');
    const recentConfidence =
      confValues.length > 0
        ? Math.round((confValues.reduce((s, c) => s + c, 0) / confValues.length) * 10) / 10
        : null;

    const confidenceFactor = recentConfidence ? recentConfidence / 5 : 0.4;
    const coverageFactor = Math.min(1, topicAttempts.length / 3);
    const completedRevs = topicRevs.filter((r) => r.status === 'completed').length;
    const revisionBonus = Math.min(0.15, completedRevs * 0.05);
    const lapsePenalty = Math.min(
      0.2,
      topicRevs.reduce((s, r) => s + (r.resetCount > 0 ? 0.06 : 0), 0),
    );

    const raw =
      (independenceRatio * 0.42 +
        confidenceFactor * 0.33 +
        coverageFactor * 0.25 +
        revisionBonus -
        lapsePenalty) *
      100;
    const masteryScore = Math.max(0, Math.min(100, Math.round(raw)));

    const masteryLabel: DsaTopicMastery['masteryLabel'] =
      masteryScore >= 80
        ? 'Strong'
        : masteryScore >= 60
          ? 'Solid'
          : masteryScore >= 38
            ? 'Building'
            : 'Foundational';

    // Pull concise unique mistakes/challenges
    const mistakeSet = new Set<string>();
    for (const a of topicAttempts) {
      if (a.reflection.mistakesMade?.trim()) {
        mistakeSet.add(a.reflection.mistakesMade.trim().slice(0, 90));
      } else if (a.reflection.whereStuck?.trim()) {
        mistakeSet.add(a.reflection.whereStuck.trim().slice(0, 90));
      }
      if (mistakeSet.size >= 3) break;
    }

    return {
      topic,
      attempted: topicAttempts.length,
      solvedIndependently,
      recentConfidence,
      commonMistakes: Array.from(mistakeSet),
      revisionsDue,
      masteryScore,
      masteryLabel,
    };
  });
}

function toAssignedQuestion(
  slot: 1 | 2,
  problem: DsaProblemSeed,
  reason: string,
  isRevision: boolean,
): DsaAssignedQuestion {
  return {
    slot,
    problemId: problem.id,
    title: problem.title,
    platform: problem.platform,
    url: problem.url,
    difficulty: problem.difficulty,
    topic: problem.topic,
    subtopic: problem.subtopic,
    reason,
    estimatedMinutes: problem.estimatedMinutes,
    prerequisites: problem.prerequisites ?? [],
    isRevision,
    state: 'pending',
  };
}

/**
 * Adaptive 2-question daily generator:
 * - Always picks EXACTLY 2 distinct verified problems.
 * - Q1 targets the most recent weakness / struggle (steps down difficulty if repeated struggle).
 * - Q2 prioritizes due spaced revision → reinforcement/progression → next uncovered topic.
 * - Never punishes missed days; simply continues from latest history.
 */
export function selectDailyDsaQuestions(input: {
  todayKey: string;
  attempts: DsaAttemptRecord[];
  revisions: DsaRevisionItem[];
}): {
  learningFocus: string;
  questions: [DsaAssignedQuestion, DsaAssignedQuestion];
} {
  const { todayKey, attempts, revisions } = input;
  const sortedAttempts = [...attempts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const attemptedIds = new Set(sortedAttempts.map((a) => a.problemId));

  // Identify most recent struggle (status or low confidence or hints needed)
  const latestStruggle = sortedAttempts.slice(0, 8).find((a) => {
    const st = a.reflection.status;
    return (
      st === 'could_not_solve' ||
      st === 'partially_solved' ||
      st === 'solved_after_approach' ||
      st === 'solved_with_hints' ||
      (typeof a.reflection.confidence === 'number' && a.reflection.confidence <= 3) ||
      a.reflection.revisionNeeded === 'yes'
    );
  });

  // Identify strong recent attempt to step up difficulty gradually
  const latestStrong = sortedAttempts.slice(0, 6).find(
    (a) =>
      a.reflection.status === 'solved_independently' &&
      (a.reflection.confidence ?? 3) >= 4,
  );

  // Pick Q1 (Weakness / Foundational Focus)
  let q1Problem: DsaProblemSeed | undefined;
  let q1Reason = '';
  let q1IsRevision = false;

  if (latestStruggle) {
    const sameTopicUnseen = VERIFIED_DSA_BANK.filter(
      (p) => p.topic === latestStruggle.topic && !attemptedIds.has(p.id),
    ).sort((a, b) => a.level - b.level);

    const prevProblem = VERIFIED_DSA_BANK.find((p) => p.id === latestStruggle.problemId);
    const repeatStruggle =
      latestStruggle.reflection.status === 'could_not_solve' ||
      (latestStruggle.reflection.confidence ?? 3) <= 2;

    if (sameTopicUnseen.length > 0) {
      // Step down/stay foundational if repeatedly struggling
      q1Problem = repeatStruggle
        ? sameTopicUnseen[0]
        : sameTopicUnseen.find((p) => p.level <= (prevProblem?.level ?? 2)) ?? sameTopicUnseen[0];
      const stuckHint = latestStruggle.reflection.whereStuck?.trim()
        ? ` focusing past "${latestStruggle.reflection.whereStuck.trim().slice(0, 60)}"`
        : '';
      q1Reason = repeatStruggle
        ? `Foundational ${latestStruggle.topic} practice to rebuild confidence after finding "${latestStruggle.title}" tough${stuckHint}.`
        : `Addresses your recent ${latestStruggle.topic} reflection on "${latestStruggle.title}"${stuckHint}.`;
    } else if (prevProblem) {
      q1Problem = prevProblem;
      q1IsRevision = true;
      q1Reason = `Scheduled retry of "${prevProblem.title}" to solidify ${prevProblem.topic} independently.`;
    }
  }

  if (!q1Problem) {
    // Pick the earliest foundational unseen problem
    q1Problem =
      VERIFIED_DSA_BANK.filter((p) => !attemptedIds.has(p.id) && p.level === 1)[0] ??
      VERIFIED_DSA_BANK.filter((p) => !attemptedIds.has(p.id))[0] ??
      VERIFIED_DSA_BANK[0];
    q1Reason =
      sortedAttempts.length === 0
        ? `Warm foundational start in ${q1Problem.topic} to calibrate your adaptive profile.`
        : `Next foundational step in ${q1Problem.topic} to keep broad interview coverage.`;
  }

  // Pick Q2 (Spaced Revision → Reinforcement / Progression → Uncovered Topic)
  let q2Problem: DsaProblemSeed | undefined;
  let q2Reason = '';
  let q2IsRevision = false;

  const dueRevision = revisions
    .filter(
      (r) =>
        r.status === 'pending' &&
        r.dueDate <= todayKey &&
        r.problemId !== q1Problem!.id,
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  if (dueRevision) {
    const found = VERIFIED_DSA_BANK.find((p) => p.id === dueRevision.problemId);
    if (found) {
      q2Problem = found;
      q2IsRevision = true;
      q2Reason = `Spaced revision due (${dueRevision.intervalDays}-day interval) from ${dueRevision.topic}: ${dueRevision.reason ?? 'refresh recall without peeking.'}`;
    }
  }

  if (!q2Problem && latestStruggle) {
    const reinforce = VERIFIED_DSA_BANK.filter(
      (p) =>
        p.topic === latestStruggle.topic &&
        p.id !== q1Problem!.id &&
        !attemptedIds.has(p.id),
    ).sort((a, b) => a.level - b.level)[0];
    if (reinforce) {
      q2Problem = reinforce;
      q2Reason = `Tests ${latestStruggle.topic} from a slightly different angle to reinforce today's pattern.`;
    }
  }

  if (!q2Problem && latestStrong) {
    const prev = VERIFIED_DSA_BANK.find((p) => p.id === latestStrong.problemId);
    const stepUp = VERIFIED_DSA_BANK.filter(
      (p) =>
        p.topic === latestStrong.topic &&
        p.id !== q1Problem!.id &&
        !attemptedIds.has(p.id) &&
        p.level > (prev?.level ?? 1),
    ).sort((a, b) => a.level - b.level)[0];
    if (stepUp) {
      q2Problem = stepUp;
      q2Reason = `You solved "${latestStrong.title}" independently with strong confidence — stepping up complexity gradually.`;
    }
  }

  if (!q2Problem) {
    // Choose a distinct topic not yet attempted
    const seenTopics = new Set(sortedAttempts.map((a) => a.topic));
    const unseenDifferentTopic = VERIFIED_DSA_BANK.find(
      (p) =>
        p.id !== q1Problem!.id &&
        !attemptedIds.has(p.id) &&
        p.topic !== q1Problem!.topic &&
        !seenTopics.has(p.topic),
    );
    q2Problem =
      unseenDifferentTopic ??
      VERIFIED_DSA_BANK.find((p) => p.id !== q1Problem!.id && !attemptedIds.has(p.id)) ??
      VERIFIED_DSA_BANK.find((p) => p.id !== q1Problem!.id) ??
      VERIFIED_DSA_BANK[1];
    q2Reason = `Balanced coverage in ${q2Problem.topic} (${q2Problem.subtopic}) alongside today's primary focus.`;
  }

  const learningFocus = q2IsRevision
    ? `${q1Problem.topic} clarity + ${q2Problem.topic} spaced recall`
    : q1Problem.topic === q2Problem.topic
      ? `Deep dive into ${q1Problem.topic} patterns`
      : `${q1Problem.topic} + ${q2Problem.topic}`;

  return {
    learningFocus,
    questions: [
      toAssignedQuestion(1, q1Problem, q1Reason, q1IsRevision),
      toAssignedQuestion(2, q2Problem, q2Reason, q2IsRevision),
    ],
  };
}

/**
 * Generates an honest, concrete Daily Learning Summary using Gemini if configured,
 * otherwise a clearly labeled deterministic rules summary (`guided-fallback`).
 */
export async function generateDailyDsaSummary(
  questions: DsaAssignedQuestion[],
): Promise<DsaDailySummary> {
  const reflected = questions.filter((q) => q.reflection);
  const independent = reflected.filter((q) => q.reflection?.status === 'solved_independently');
  const struggled = reflected.filter(
    (q) =>
      q.reflection?.status === 'could_not_solve' ||
      q.reflection?.status === 'partially_solved' ||
      q.reflection?.status === 'solved_after_approach' ||
      (q.reflection?.confidence ?? 5) <= 2,
  );
  const lessons = reflected
    .map((q) => q.reflection?.whatLearned?.trim())
    .filter((s): s is string => Boolean(s));
  const mistakes = reflected
    .map((q) => q.reflection?.mistakesMade?.trim() || q.reflection?.whereStuck?.trim())
    .filter((s): s is string => Boolean(s));

  const fallback: DsaDailySummary = {
    didWell:
      independent.length > 0
        ? `Solved ${independent.map((q) => `"${q.title}"`).join(' and ')} independently.`
        : `Showed up and logged honest reflections on ${reflected.length} problem(s).`,
    struggledWith:
      struggled.length > 0
        ? `${struggled.map((q) => `"${q.title}" (${q.topic})`).join(', ')} needed extra support.`
        : 'No major blockers flagged today.',
    learned: lessons.length > 0 ? lessons.join(' • ') : 'Capture 1 crisp takeaway inside your reflection to sharpen retention.',
    toImprove:
      mistakes.length > 0
        ? `Watch out for: ${mistakes.join(' • ')}`
        : 'Before coding, dry-run one small edge case by hand.',
    tomorrowFocus:
      struggled.length > 0
        ? `Revisit ${struggled[0].topic} with an easier foundational step before raising difficulty.`
        : 'Keep momentum with one progression step and any due spaced revision.',
    sourceMode: 'guided-fallback',
    generatedAt: new Date().toISOString(),
  };

  if (env.aiProvider === 'gemini' && env.geminiApiKey && reflected.length > 0) {
    try {
      const prompt = `Analyze today's DSA reflections honestly and concretely (zero generic motivation, zero fluff). Return strict JSON with keys: didWell, struggledWith, learned, toImprove, tomorrowFocus.
Reflections:
${reflected
  .map(
    (q) =>
      `- ${q.title} (${q.topic}, ${q.difficulty}): status=${q.reflection?.status}, help=${q.reflection?.helpNeeded}, confidence=${q.reflection?.confidence}/5, stuck="${q.reflection?.whereStuck ?? ''}", challenge="${q.reflection?.mainChallenge ?? ''}", mistakes="${q.reflection?.mistakesMade ?? ''}", learned="${q.reflection?.whatLearned ?? ''}"`,
  )
  .join('\n')}`;
      const preferred =
        env.aiModel && env.aiModel !== 'gemini-2.0-flash' ? env.aiModel : 'gemini-2.5-flash';
      const candidates = Array.from(
        new Set([preferred, 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite']),
      );
      for (const modelId of candidates) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${env.geminiApiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        });
        if (!res.ok) continue;
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<DsaDailySummary>;
          if (parsed.didWell && parsed.tomorrowFocus) {
            return {
              didWell: String(parsed.didWell),
              struggledWith: String(parsed.struggledWith ?? fallback.struggledWith),
              learned: String(parsed.learned ?? fallback.learned),
              toImprove: String(parsed.toImprove ?? fallback.toImprove),
              tomorrowFocus: String(parsed.tomorrowFocus),
              sourceMode: 'live-llm',
              generatedAt: new Date().toISOString(),
            };
          }
        }
      }
    } catch {
      // Honest fallback below
    }
  }

  return fallback;
}
