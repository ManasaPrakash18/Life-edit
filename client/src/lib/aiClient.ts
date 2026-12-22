import type { AiProposal, AppMode, EnergyLevel, LifeCategory } from '@life-edit/shared';
import { apiRequest } from './apiClient';
import { createId } from './utils';

export interface AiStatusResponse {
  provider: string;
  liveConfigured: boolean;
  mode: 'live-llm' | 'guided-fallback';
  model: string;
}

export interface AiReplyResponse {
  content: string;
  suggestedMode?: AppMode;
  suggestedAction?: string;
  sourceMode: 'live-llm' | 'guided-fallback';
}

export async function fetchAiStatus(): Promise<AiStatusResponse> {
  try {
    return await apiRequest<AiStatusResponse>('/ai/status');
  } catch {
    return { provider: 'local', liveConfigured: false, mode: 'guided-fallback', model: 'rules-engine' };
  }
}

export async function sendAiChat(input: {
  message: string;
  activeMode: AppMode;
  nextTaskTitle?: string;
  nextTaskAction?: string;
  activeQuarterTheme?: string;
  neglectedCategories?: string[];
  isFeelingDizzyOrUnwell?: boolean;
  dailyPriorityCount?: number;
}): Promise<AiReplyResponse> {
  try {
    return await apiRequest<AiReplyResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  } catch {
    // Graceful client-side guided fallback if Express server is offline
    const lower = input.message.toLowerCase();
    const suggestedMode: AppMode | undefined =
      lower.includes('overwhelm') || lower.includes('too many')
        ? 'overwhelm'
        : lower.includes('wasted') || lower.includes('missed')
          ? 'restart'
          : lower.includes("don't feel") || lower.includes('tired')
            ? 'low_energy'
            : lower.includes('concentrate') || lower.includes('focus')
              ? 'focus'
              : undefined;
    const step = input.nextTaskAction ?? 'open one file or note for 5 minutes';
    return {
      content:
        suggestedMode === 'overwhelm'
          ? 'Too many tabs are open in your mind right now. Switch to Overwhelm Mode to narrow down to 3 calm steps — nothing is as urgent as it feels.'
          : suggestedMode === 'restart'
            ? 'Nothing is ruined. Let’s do a guilt-free Restart: pick one tiny action for 10 minutes and let the earlier part of the day go.'
            : suggestedMode === 'low_energy'
              ? `Low energy calls for a smaller doorway, not more pressure. Try just: ${step}. You can stop after 5 minutes.`
              : `Let’s start super small: ${step}. Step into Zen Focus Room for 10 minutes and park any stray thoughts.`,
      suggestedMode,
      suggestedAction: step,
      sourceMode: 'guided-fallback',
    };
  }
}

export async function requestTaskBreakdown(input: {
  taskId: string;
  taskTitle: string;
  taskDescription?: string;
}): Promise<AiProposal> {
  try {
    const res = await apiRequest<{ proposal: AiProposal }>('/ai/proposals/task-breakdown', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.proposal;
  } catch {
    const steps = [
      `Open the workspace for "${input.taskTitle}"`,
      'Write a 1-line "done enough" target',
      'Complete the smallest visible piece (10 min)',
      'Pause and review what clicked or felt tricky',
      'Note the exact next step for tomorrow',
    ];
    return {
      id: createId('prop'),
      type: 'task_breakdown',
      title: `Micro-steps for: ${input.taskTitle}`,
      summary: 'Edit or uncheck any step before applying. Zero silent changes.',
      targetId: input.taskId,
      status: 'pending',
      sourceMode: 'guided-fallback',
      createdAt: new Date().toISOString(),
      items: steps.map((t, i) => ({
        id: createId(`item${i}`),
        kind: 'subtask',
        title: t,
        estimatedMinutes: i === 0 ? 3 : 10,
        selected: true,
        targetId: input.taskId,
      })),
    };
  }
}

export async function requestGoalBreakdown(input: {
  goalId: string;
  goalTitle: string;
  goalDescription?: string;
  category: LifeCategory;
}): Promise<AiProposal> {
  try {
    const res = await apiRequest<{ proposal: AiProposal }>('/ai/proposals/goal-breakdown', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.proposal;
  } catch {
    return {
      id: createId('prop'),
      type: 'goal_breakdown',
      title: `Milestones for: ${input.goalTitle}`,
      summary: 'Review and edit before adding to your goal.',
      targetId: input.goalId,
      status: 'pending',
      sourceMode: 'guided-fallback',
      createdAt: new Date().toISOString(),
      items: [
        {
          id: createId('ms'),
          kind: 'milestone',
          title: 'Define one weekly 20-min practice block',
          detail: 'Gentle consistency beats marathon sprints',
          selected: true,
          targetId: input.goalId,
        },
        {
          id: createId('ms'),
          kind: 'milestone',
          title: 'Finish one visible mini-outcome',
          detail: 'Proof of progress you can celebrate',
          selected: true,
          targetId: input.goalId,
        },
        {
          id: createId('ms'),
          kind: 'milestone',
          title: 'Review & adjust at month-end',
          detail: 'No guilt — adapt to real capacity',
          selected: true,
          targetId: input.goalId,
        },
      ],
    };
  }
}

export async function requestDailyPlan(input: {
  energy: EnergyLevel;
  availableMinutes: number;
  openTasks: Array<{ id: string; title: string; energyRequired: EnergyLevel; estimatedMinutes?: number }>;
}): Promise<AiProposal> {
  try {
    const res = await apiRequest<{ proposal: AiProposal }>('/ai/proposals/daily-plan', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.proposal;
  } catch {
    const budget = Math.max(15, Math.round(input.availableMinutes * 0.8));
    const picked: typeof input.openTasks = [];
    let used = 0;
    for (const t of input.openTasks) {
      if (picked.length >= 3) break;
      const est = t.estimatedMinutes ?? 25;
      if (picked.length === 0 || used + est <= budget) {
        picked.push(t);
        used += est;
      }
    }
    return {
      id: createId('prop'),
      type: 'daily_plan',
      title: `Suggested Top ${picked.length} (${input.energy} energy)`,
      summary: `Uses ~${used}m of ${input.availableMinutes}m, reserving ~${Math.max(0, input.availableMinutes - used)}m buffer.`,
      status: 'pending',
      sourceMode: 'guided-fallback',
      createdAt: new Date().toISOString(),
      items: picked.map((t) => ({
        id: createId('pin'),
        kind: 'priority_pin',
        title: t.title,
        estimatedMinutes: t.estimatedMinutes ?? 25,
        selected: true,
        targetId: t.id,
      })),
    };
  }
}
