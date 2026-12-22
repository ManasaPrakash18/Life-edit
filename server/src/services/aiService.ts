import type {
  AiProposal,
  AppMode,
  BucketCategory,
  EnergyLevel,
  LifeCategory,
} from '@life-edit/shared';
import { env } from '../config/env.js';

export interface AiStatusInfo {
  provider: 'anthropic' | 'openai' | 'gemini';
  liveConfigured: boolean;
  mode: 'live-llm' | 'guided-fallback';
  model: string;
}

export function getAiStatus(): AiStatusInfo {
  const provider = env.aiProvider;
  const hasKey =
    (provider === 'anthropic' && Boolean(env.anthropicApiKey)) ||
    (provider === 'openai' && Boolean(env.openaiApiKey)) ||
    (provider === 'gemini' && Boolean(env.geminiApiKey));

  const defaultModels = {
    anthropic: 'claude-sonnet-4-20250514',
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.5-flash',
  };

  const configuredModel = env.aiModel || defaultModels[provider];
  // Gracefully upgrade retired Gemini 2.0 Flash IDs without touching server/.env
  const resolvedModel =
    provider === 'gemini' && configuredModel === 'gemini-2.0-flash'
      ? 'gemini-2.5-flash'
      : configuredModel;

  return {
    provider,
    liveConfigured: hasKey,
    mode: hasKey ? 'live-llm' : 'guided-fallback',
    model: resolvedModel,
  };
}

/**
 * Calls the configured live LLM provider via native fetch (zero SDK bloat).
 * Returns null if no API key is configured or provider call fails gracefully.
 */
async function callLiveLlm(systemPrompt: string, userPrompt: string): Promise<string | null> {
  const status = getAiStatus();
  if (!status.liveConfigured) return null;

  try {
    if (status.provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.anthropicApiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: status.model,
          max_tokens: 600,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { content?: Array<{ text?: string }> };
      return data.content?.[0]?.text ?? null;
    }

    if (status.provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: status.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 600,
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      return data.choices?.[0]?.message?.content ?? null;
    }

    // Gemini REST endpoint with automatic fallback if a model hits temporary 404/503 spikes
    const candidates = Array.from(
      new Set([status.model, 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite']),
    );
    for (const modelId of candidates) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${env.geminiApiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: userPrompt }] }],
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
    }
    return null;
  } catch {
    return null;
  }
}

const COMPANION_SYSTEM = `You are the Life Edit AI Companion for a university student with ADHD preparing for a software engineering career (living in a PG where meals are provided — never suggest cooking or meal planning).
Safety & tone rules:
- Empathetic, grounded, zero guilt, zero cheesy motivational speeches, one concrete tiny next action.
- Respect the user's 2027 quarterly roadmap theme and gently balance neglected life categories (career without neglecting health, relationships, and rest).
- If the user mentions dizziness, feeling unwell, lightheadedness, or low sleep recovery, NEVER push intense study or workouts — suggest gentle rest, hydration, and remind them to seek medical evaluation if dizziness recurs.
- If overloaded (>3 priorities today), advise cutting back and leaving buffers.
- Keep replies to 2-4 crisp sentences.`;

export async function generateCompanionReply(input: {
  message: string;
  activeMode: AppMode;
  nextTaskTitle?: string;
  nextTaskAction?: string;
  activeQuarterTheme?: string;
  neglectedCategories?: string[];
  isFeelingDizzyOrUnwell?: boolean;
  dailyPriorityCount?: number;
}): Promise<{
  content: string;
  suggestedMode?: AppMode;
  suggestedAction?: string;
  sourceMode: 'live-llm' | 'guided-fallback';
}> {
  const lower = input.message.toLowerCase();
  const mentionsUnwell =
    Boolean(input.isFeelingDizzyOrUnwell) ||
    lower.includes('dizzy') ||
    lower.includes('lightheaded') ||
    lower.includes('unwell') ||
    lower.includes('faint');

  let suggestedMode: AppMode | undefined;
  if (mentionsUnwell || lower.includes('tired') || lower.includes("don't feel") || lower.includes('exhausted')) {
    suggestedMode = 'low_energy';
  } else if (lower.includes('overwhelm') || lower.includes('too many') || lower.includes('panic')) {
    suggestedMode = 'overwhelm';
  } else if (lower.includes('wasted') || lower.includes('missed') || lower.includes('guilt')) {
    suggestedMode = 'restart';
  } else if (lower.includes('concentrate') || lower.includes('focus') || lower.includes('start')) {
    suggestedMode = 'focus';
  }

  const contextLines = [
    `Active mode: ${input.activeMode}.`,
    `Next task: ${input.nextTaskTitle ?? 'none'} (first step: ${input.nextTaskAction ?? 'n/a'}).`,
    input.activeQuarterTheme ? `2027 Quarter Theme: ${input.activeQuarterTheme}.` : '',
    typeof input.dailyPriorityCount === 'number'
      ? `Daily priorities pinned today: ${input.dailyPriorityCount} (healthy max is 3).`
      : '',
    input.neglectedCategories?.length
      ? `Quiet/untouched life areas lately: ${input.neglectedCategories.join(', ')}.`
      : '',
    mentionsUnwell ? 'SAFETY FLAG: User reports dizziness or feeling unwell today.' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const live = await callLiveLlm(
    COMPANION_SYSTEM,
    `${contextLines}\nUser says: "${input.message}"`,
  );
  if (live) {
    return {
      content: live.trim(),
      suggestedMode,
      suggestedAction: mentionsUnwell ? 'Drink water, rest, and skip intense tasks today' : input.nextTaskAction,
      sourceMode: 'live-llm',
    };
  }

  // Safety-first guided fallback when dizziness/unwell is reported
  if (mentionsUnwell) {
    return {
      content:
        'Please pause intense study or workouts right now — sit or lie down comfortably, drink some water, and rest. If dizziness keeps coming back, please check in with a doctor for a proper medical evaluation.',
      suggestedMode: 'low_energy',
      suggestedAction: 'Pause, hydrate, and rest gently today',
      sourceMode: 'guided-fallback',
    };
  }

  // Honest guided rules-based response when no API key is configured
  const tinyStep = input.nextTaskAction ?? 'open just one file or note for 5 minutes';
  if (suggestedMode === 'overwhelm') {
    return {
      content:
        'That heavy feeling usually means too many tabs are open in your brain at once. You do not need to finish the whole list — switch to Overwhelm Mode to hide the clutter and pick just one tiny step.',
      suggestedMode: 'overwhelm',
      suggestedAction: tinyStep,
      sourceMode: 'guided-fallback',
    };
  }
  if (suggestedMode === 'restart') {
    return {
      content:
        'The morning is gone, and that is completely okay — beating yourself up steals energy from right now. Let’s do a guilt-free Restart: pick one small win for the next 10 minutes and count it as a fresh start.',
      suggestedMode: 'restart',
      suggestedAction: tinyStep,
      sourceMode: 'guided-fallback',
    };
  }
  if (suggestedMode === 'low_energy') {
    return {
      content:
        'Low motivation usually asks for a smaller doorway, not more willpower. Switch to Low Energy mode or do only the easiest first piece: ' +
        tinyStep +
        '. You are allowed to stop after 5 minutes.',
      suggestedMode: 'low_energy',
      suggestedAction: tinyStep,
      sourceMode: 'guided-fallback',
    };
  }
  if (suggestedMode === 'focus') {
    return {
      content: `Let’s lower the friction completely. Step into Zen Focus Room for 10 minutes with one tiny goal: ${tinyStep}. Park any distracting thought in the lot and come right back.`,
      suggestedMode: 'focus',
      suggestedAction: tinyStep,
      sourceMode: 'guided-fallback',
    };
  }
  return {
    content: input.nextTaskTitle
      ? `Here is a calm next move: work on "${input.nextTaskTitle}" by starting with "${tinyStep}". Keep buffers between tasks so today stays realistic.`
      : 'Start by parking everything circling in your head into Quick Capture, then pick one single 15-minute action.',
    suggestedAction: tinyStep,
    sourceMode: 'guided-fallback',
  };
}

export function buildTaskBreakdownProposal(input: {
  taskId: string;
  taskTitle: string;
}): AiProposal {
  const lower = input.taskTitle.toLowerCase();
  const steps = lower.includes('dsa') || lower.includes('interview') || lower.includes('sliding')
    ? [
        'Pick one exact problem or concept (no browsing playlists)',
        'Review the core pattern or template for 5 minutes',
        'Solve one easy warm-up example',
        'Try one medium problem with a 20-minute cap',
        'Write down 1 mistake or insight you learned',
      ]
    : lower.includes('os') || lower.includes('dbms') || lower.includes('cn') || lower.includes('oop')
      ? [
          'Pick one single sub-topic to revise',
          'Skim your short notes for 8 minutes',
          'Explain the concept out loud in 3 simple sentences',
          'Write 3 quick interview Q&A bullets',
          'Mark done and take a 5-minute stretch break',
        ]
      : [
          `Open the workspace/tab for "${input.taskTitle}"`,
          'Write down what "done enough" looks like in 1 line',
          'Work on the smallest visible piece for 10 minutes',
          'Review quick progress & decide whether to continue or pause',
          'Note the exact next step for next time',
        ];

  return {
    id: `prop-${Date.now().toString(36)}`,
    type: 'task_breakdown',
    title: `Micro-steps for: ${input.taskTitle}`,
    summary: 'Edit, uncheck, or tweak any step before confirming. Nothing changes until you click Apply.',
    targetId: input.taskId,
    status: 'pending',
    sourceMode: 'guided-fallback',
    createdAt: new Date().toISOString(),
    items: steps.map((title, idx) => ({
      id: `item-${idx}`,
      kind: 'subtask',
      title,
      estimatedMinutes: idx === 0 ? 3 : 10,
      selected: true,
      targetId: input.taskId,
    })),
  };
}

export function buildGoalBreakdownProposal(input: {
  goalId: string;
  goalTitle: string;
  category: LifeCategory;
}): AiProposal {
  const presets: Record<LifeCategory, Array<{ title: string; detail: string }>> = {
    career: [
      { title: 'Pick 1 core DSA pattern per week', detail: 'Consistent easy + medium reps over marathons' },
      { title: 'Revise 1 CS fundamental note twice weekly', detail: 'Short interview-ready bullets (DBMS, OS, CN, OOP)' },
      { title: 'Ship a small visible MERN feature weekly', detail: 'Build portfolio proof steadily' },
    ],
    health: [
      { title: 'Commit to 3–4 manageable strength sessions', detail: 'Respect sleep and energy windows' },
      { title: 'Show up for regular PG vegetarian meals', detail: 'Meals are served by your PG' },
      { title: 'Daily 5-min posture & stretch reset', detail: 'Ease desk stiffness gently' },
    ],
    finance: [
      { title: 'Track monthly savings transfer first', detail: 'Automate toward ₹1,00,000 target' },
      { title: 'Read 1 beginner personal finance explainer weekly', detail: 'Emergency fund, SIPs & gold basics' },
      { title: 'Separate travel fund bucket', detail: 'Small steady contributions when feasible' },
    ],
    content_creation: [
      { title: 'Brainstorm 5 honest idea hooks in your Idea Bank', detail: 'Lifestyle, student journey, or funny wellbeing' },
      { title: 'Draft 1 short IG reel script (under 45 seconds)', detail: 'Aim for consistency over perfection' },
      { title: 'Record 1 practice clip for on-camera confidence', detail: 'No pressure to post immediately' },
    ],
    hobbies: [
      { title: 'Capture 3 funny relatable reel hooks in Inbox', detail: 'Low-pressure brainstorming anytime' },
      { title: 'Record 1 short draft clip (no posting pressure)', detail: 'Build on-camera confidence gently' },
      { title: 'Protect 1 monthly dance & weekly crochet block', detail: 'Keep joy outside career metrics' },
    ],
    personal_growth: [
      { title: '10 minutes of reading before scrolling', detail: 'Counts even on low-energy nights' },
      { title: 'Use Quick Capture instead of overthinking loops', detail: 'Externalize thoughts cleanly' },
      { title: 'Practice 1 short spoken English/Hindi summary', detail: 'Build calm communication confidence' },
    ],
    travel: [
      { title: 'Compare Vietnam vs Bali rough budget & season', detail: 'One relaxed 20-minute research session' },
      { title: 'Set a rough 2027 trip savings estimate', detail: 'Connect gently with your Finance goal' },
    ],
    relationships: [
      { title: 'Send 1 genuine check-in message to a friend', detail: 'Small warmth without pressure' },
      { title: 'Reflect on 1 healthy boundary this week', detail: 'Qualitative intention — never a metric' },
    ],
    lifestyle: [
      { title: 'Build a calm 10-minute weekly reset routine', detail: 'Tidy desk, laundry check, plan loosely' },
      { title: 'Estimate monthly independent living costs in Bengaluru', detail: 'Practical clarity toward future move' },
    ],
  };

  return {
    id: `prop-${Date.now().toString(36)}`,
    type: 'goal_breakdown',
    title: `Milestone plan: ${input.goalTitle}`,
    summary: 'Review and edit before saving. Only checked milestones are added to your goal.',
    targetId: input.goalId,
    status: 'pending',
    sourceMode: 'guided-fallback',
    createdAt: new Date().toISOString(),
    items: presets[input.category].map((m, i) => ({
      id: `item-${i}`,
      kind: 'milestone',
      title: m.title,
      detail: m.detail,
      selected: true,
      targetId: input.goalId,
    })),
  };
}

export function buildDailyPlanProposal(input: {
  energy: EnergyLevel;
  availableMinutes: number;
  openTasks: Array<{ id: string; title: string; energyRequired: EnergyLevel; estimatedMinutes?: number }>;
}): AiProposal {
  // Always reserve ~20% buffer time — never schedule every available minute!
  const usableBudget = Math.max(15, Math.round(input.availableMinutes * 0.8));
  const energyRank = (taskEnergy: EnergyLevel): number => {
    if (taskEnergy === input.energy) return 0;
    if (input.energy === 'low' && taskEnergy === 'high') return 3;
    return 1;
  };

  const sorted = [...input.openTasks].sort((a, b) => energyRank(a.energyRequired) - energyRank(b.energyRequired));
  const picked: typeof sorted = [];
  let used = 0;

  for (const t of sorted) {
    if (picked.length >= 3) break;
    const est = t.estimatedMinutes ?? 25;
    if (picked.length === 0 || used + est <= usableBudget) {
      picked.push(t);
      used += est;
    }
  }

  return {
    id: `prop-${Date.now().toString(36)}`,
    type: 'daily_plan',
    title: `Suggested Top ${picked.length} (${input.energy} energy)`,
    summary: `Uses ~${used} min out of ${input.availableMinutes} min available, keeping ~${Math.max(0, input.availableMinutes - used)} min of buffer room.`,
    status: 'pending',
    sourceMode: 'guided-fallback',
    createdAt: new Date().toISOString(),
    items: picked.map((t, idx) => ({
      id: `pin-${idx}`,
      kind: 'priority_pin',
      title: t.title,
      estimatedMinutes: t.estimatedMinutes ?? 25,
      selected: true,
      targetId: t.id,
    })),
  };
}

export interface BucketSuggestionIdea {
  title: string;
  description: string;
  category: BucketCategory;
  estimatedBudget: number;
  location?: string;
}

export async function generateWeeklyReviewSummary(input: {
  completedTasks: number;
  focusMinutes: number;
  habitsDoneCount: number;
  consentedJournalNotes: string[];
}): Promise<{ summary: string; sourceMode: 'live-llm' | 'guided-fallback' }> {
  const prompt = `Summarize this week warmly and honestly in 2-3 short sentences (zero guilt, no medical diagnosis, no cooking/meal-planning mentions):
- Completed tasks: ${input.completedTasks}
- Focus minutes: ${input.focusMinutes}
- Habit check-ins: ${input.habitsDoneCount}
- Consented journal reflections shared: ${
    input.consentedJournalNotes.length > 0
      ? input.consentedJournalNotes.join(' | ')
      : 'None (user kept journal entries private)'
  }`;

  const live = await callLiveLlm(COMPANION_SYSTEM, prompt);
  if (live) {
    return { summary: live.trim(), sourceMode: 'live-llm' };
  }

  const summary = `This week you completed ${input.completedTasks} task${input.completedTasks === 1 ? '' : 's'}, logged ${input.focusMinutes} focus minutes, and checked in on ${input.habitsDoneCount} habit moments.${
    input.consentedJournalNotes.length > 0
      ? ` Based on ${input.consentedJournalNotes.length} consented reflection note(s), keep honoring small steady wins.`
      : ' (No private journal entries were shared.)'
  }`;
  return { summary, sourceMode: 'guided-fallback' };
}

export async function generateBucketSuggestions(input: {
  category: BucketCategory;
  availableTime: 'afternoon' | 'weekend' | 'week_trip' | 'flexible';
  budgetInr: number;
  interests?: string;
}): Promise<{ suggestions: BucketSuggestionIdea[]; sourceMode: 'live-llm' | 'guided-fallback' }> {
  const prompt = `Suggest exactly 4 fresh, joyful, realistic bucket-list experiences as a pure JSON array (no markdown fences) with keys: title, description, estimatedBudget (number in INR), location (optional short string).
User preference: category="${input.category}", availableTime="${input.availableTime}", maxBudgetINR=${input.budgetInr}, interests="${input.interests ?? 'software engineering student, crochet, dance, peaceful travel, personal growth, vegetarian PG life (never suggest cooking)'}".`;

  const live = await callLiveLlm(
    'You are a warm travel & life-experience curator. Respond ONLY with valid JSON array.',
    prompt,
  );
  if (live) {
    try {
      const cleaned = live.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned) as Array<{
        title: string;
        description: string;
        estimatedBudget?: number;
        location?: string;
      }>;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          suggestions: parsed.slice(0, 4).map((x) => ({
            title: String(x.title).slice(0, 120),
            description: String(x.description).slice(0, 260),
            category: input.category,
            estimatedBudget: Math.max(0, Math.round(Number(x.estimatedBudget ?? 0))),
            location: x.location ? String(x.location).slice(0, 80) : undefined,
          })),
          sourceMode: 'live-llm',
        };
      }
    } catch {
      // Fall through cleanly to guided fallback
    }
  }

  const library: Record<BucketCategory, BucketSuggestionIdea[]> = {
    travel: [
      { title: 'Slow weekend in Pondicherry French Quarter', description: 'Cycle past pastel lanes, enjoy seaside sunrises, and bring your sketchbook.', category: 'travel', estimatedBudget: 6500, location: 'Puducherry' },
      { title: 'Coffee-estate sunrise getaway in Chikmagalur', description: 'Unplug in misty hills with long walks and warm filter coffee.', category: 'travel', estimatedBudget: 5500, location: 'Chikmagalur' },
      { title: 'Da Nang & Hoi An lantern week', description: 'Old-town evenings, calm beaches, and unforgettable street cafés.', category: 'travel', estimatedBudget: 55000, location: 'Vietnam' },
      { title: 'Explore Ubud rice terraces & slow cafés', description: 'Restorative nature escape paired with creative journaling time.', category: 'travel', estimatedBudget: 60000, location: 'Bali, Indonesia' },
    ],
    adventure: [
      { title: 'Catch sunrise atop Nandi Hills or Skandagiri', description: 'Early morning breeze above the clouds with a thermos of chai.', category: 'adventure', estimatedBudget: 1200, location: 'Near Bengaluru' },
      { title: 'Try a beginner indoor bouldering session', description: 'Fun problem-solving workout that gets you out of your head.', category: 'adventure', estimatedBudget: 900 },
      { title: 'Scenic coastal train journey with a window seat', description: 'Music, snacks, and watching the landscape roll by slowly.', category: 'adventure', estimatedBudget: 2500 },
      { title: 'Kayak on calm backwaters at golden hour', description: 'Peaceful water adventure with zero adrenaline pressure.', category: 'adventure', estimatedBudget: 1500 },
    ],
    learning: [
      { title: 'Attend a live tech meetup or hackathon', description: 'Meet curious builders in person and absorb real-world energy.', category: 'learning', estimatedBudget: 300, location: 'Bengaluru' },
      { title: 'Take a weekend pottery or ceramic glazing class', description: 'Tactile beginner craft with a real mug to keep.', category: 'learning', estimatedBudget: 1800 },
      { title: 'Visit a planetarium or science museum', description: 'Spark curiosity just for the wonder of it.', category: 'learning', estimatedBudget: 300 },
      { title: 'Read 1 full non-tech book in a single cozy weekend', description: 'Zero guilt, warm drink, quiet afternoon.', category: 'learning', estimatedBudget: 350 },
    ],
    health: [
      { title: 'Join a sunrise park run or slow 5K walk', description: 'Move alongside friendly people in fresh morning air.', category: 'health', estimatedBudget: 0 },
      { title: 'Book a restorative stretch / yoga class', description: 'Release desk tension in a calm studio setting.', category: 'health', estimatedBudget: 600 },
      { title: 'Botanical garden slow-walk afternoon', description: '10,000 effortless steps surrounded by trees and shade.', category: 'health', estimatedBudget: 100 },
      { title: 'Try swimming laps at a clean local pool', description: 'Low-impact, refreshing, and deeply calming for ADHD minds.', category: 'health', estimatedBudget: 500 },
    ],
    social: [
      { title: 'Board-game café evening with friends', description: 'Easy laughter and zero awkward small talk.', category: 'social', estimatedBudget: 700 },
      { title: 'Start a friendly chat at a hobby club or workshop', description: 'Small low-stakes practice talking to new people.', category: 'social', estimatedBudget: 400 },
      { title: 'Host a sunset picnic with playlists & photos', description: 'Simple snacks from the bakery and unhurried memories.', category: 'social', estimatedBudget: 600 },
      { title: 'Watch an indie film or open-mic comedy night', description: 'Share a fun evening out without overplanning.', category: 'social', estimatedBudget: 500 },
    ],
    creativity: [
      { title: 'Crochet a tiny gift pouch for someone you love', description: 'Cozy handmade keepsake that takes one relaxed weekend.', category: 'creativity', estimatedBudget: 400 },
      { title: 'Film a playful, relatable emotional-wellbeing reel', description: 'Laugh at overthinking and share your authentic voice.', category: 'creativity', estimatedBudget: 0 },
      { title: 'Drop in to a freestyle dance session', description: 'Let music shake off the whole week’s stress.', category: 'creativity', estimatedBudget: 600 },
      { title: 'Start a physical travel & memory scrapbook', description: 'Print tickets, polaroids, and favourite tiny quotes.', category: 'creativity', estimatedBudget: 800 },
    ],
    personal_growth: [
      { title: 'Solo movie date in a comfy seat', description: 'Prove to yourself that enjoying your own company feels amazing.', category: 'personal_growth', estimatedBudget: 400 },
      { title: 'Spend 3 hours completely phone-free in a quiet café', description: 'Journal, daydream, and reset your attention span.', category: 'personal_growth', estimatedBudget: 350 },
      { title: 'Write a kind letter to your 2028 self', description: 'Capture what you hope for and what you are already proud of.', category: 'personal_growth', estimatedBudget: 0 },
      { title: 'Book a confidence-boosting haircut or grooming refresh', description: 'Step into your next chapter feeling put-together.', category: 'personal_growth', estimatedBudget: 1000 },
    ],
    lifestyle: [
      { title: 'Curate a peaceful desk corner with warm lamp & plant', description: 'Make studying and creating feel genuinely inviting.', category: 'lifestyle', estimatedBudget: 1200 },
      { title: 'Create a dedicated travel-savings digital jar', description: 'Name it after your dream trip and watch small deposits grow.', category: 'lifestyle', estimatedBudget: 0 },
      { title: 'Print 10 favourite photos for your wall', description: 'Bring warm memories into your everyday room.', category: 'lifestyle', estimatedBudget: 300 },
      { title: 'Visit a calm Sunday flea or craft market', description: 'Browse handmade art, tote bags, and cozy inspiration.', category: 'lifestyle', estimatedBudget: 500 },
    ],
  };

  return {
    suggestions: library[input.category].filter((item) =>
      input.budgetInr === 0 ? item.estimatedBudget === 0 : item.estimatedBudget <= input.budgetInr * 1.5 || library[input.category].indexOf(item) < 2,
    ).slice(0, 4),
    sourceMode: 'guided-fallback',
  };
}
