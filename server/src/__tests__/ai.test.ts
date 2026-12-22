import { describe, expect, it } from 'vitest';
import {
  buildDailyPlanProposal,
  buildGoalBreakdownProposal,
  buildTaskBreakdownProposal,
  generateCompanionReply,
} from '../services/aiService.js';

describe('Phase 5 AI Service', () => {
  it('reserves buffer time and never exceeds 3 daily priorities', () => {
    const proposal = buildDailyPlanProposal({
      energy: 'low',
      availableMinutes: 100,
      openTasks: [
        { id: '1', title: 'Heavy DSA', energyRequired: 'high', estimatedMinutes: 60 },
        { id: '2', title: 'Stretch reset', energyRequired: 'low', estimatedMinutes: 15 },
        { id: '3', title: 'Light reading', energyRequired: 'low', estimatedMinutes: 25 },
        { id: '4', title: 'Inbox triage', energyRequired: 'low', estimatedMinutes: 20 },
      ],
    });
    expect(proposal.items.length).toBeLessThanOrEqual(3);
    expect(proposal.items[0].targetId).toBe('2'); // Prioritizes low-energy match
    const totalMins = proposal.items.reduce((s, i) => s + (i.estimatedMinutes ?? 0), 0);
    expect(totalMins).toBeLessThanOrEqual(80); // Leaves 20% buffer
  });

  it('never suggests cooking or meal planning in health goal breakdowns', () => {
    const proposal = buildGoalBreakdownProposal({
      goalId: 'g-health',
      goalTitle: 'Stay healthy',
      category: 'health',
    });
    const combined = proposal.items.map((i) => `${i.title} ${i.detail ?? ''}`).join(' ').toLowerCase();
    expect(combined).not.toContain('meal plan');
    expect(combined).not.toContain('cook ');
  });

  it('breaks DSA tasks into small concrete micro-steps awaiting confirmation', () => {
    const proposal = buildTaskBreakdownProposal({ taskId: 't-1', taskTitle: 'DSA Interview Prep' });
    expect(proposal.status).toBe('pending');
    expect(proposal.items.length).toBe(5);
  });

  it('recommends guilt-free Restart mode when user says they wasted the morning', async () => {
    const reply = await generateCompanionReply({
      message: 'I wasted the whole morning',
      activeMode: 'standard',
    });
    expect(reply.suggestedMode).toBe('restart');
  });

  it('pauses intense tasks and recommends rest when user feels dizzy', async () => {
    const reply = await generateCompanionReply({
      message: 'I feel dizzy today',
      activeMode: 'standard',
      isFeelingDizzyOrUnwell: true,
    });
    expect(reply.suggestedMode).toBe('low_energy');
    expect(reply.suggestedAction?.toLowerCase()).toContain('rest');
  });
});
