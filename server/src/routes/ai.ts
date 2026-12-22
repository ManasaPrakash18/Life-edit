import { Router } from 'express';
import {
  aiBucketSuggestSchema,
  aiChatRequestSchema,
  aiDailyPlanRequestSchema,
  aiGoalBreakdownRequestSchema,
  aiTaskBreakdownRequestSchema,
  aiWeeklyReviewRequestSchema,
} from '@life-edit/shared';
import { validateBody } from '../middleware/validate.js';
import {
  buildDailyPlanProposal,
  buildGoalBreakdownProposal,
  buildTaskBreakdownProposal,
  generateBucketSuggestions,
  generateCompanionReply,
  generateWeeklyReviewSummary,
  getAiStatus,
} from '../services/aiService.js';

export const aiRouter = Router();

aiRouter.get('/status', (_req, res) => {
  res.json(getAiStatus());
});

aiRouter.post('/chat', validateBody(aiChatRequestSchema), async (req, res) => {
  const reply = await generateCompanionReply(req.body);
  res.json(reply);
});

aiRouter.post(
  '/proposals/goal-breakdown',
  validateBody(aiGoalBreakdownRequestSchema),
  (req, res) => {
    const proposal = buildGoalBreakdownProposal(req.body);
    res.json({ proposal });
  },
);

aiRouter.post(
  '/proposals/task-breakdown',
  validateBody(aiTaskBreakdownRequestSchema),
  (req, res) => {
    const proposal = buildTaskBreakdownProposal(req.body);
    res.json({ proposal });
  },
);

aiRouter.post(
  '/proposals/daily-plan',
  validateBody(aiDailyPlanRequestSchema),
  (req, res) => {
    const proposal = buildDailyPlanProposal(req.body);
    res.json({ proposal });
  },
);

aiRouter.post(
  '/proposals/bucket-suggestions',
  validateBody(aiBucketSuggestSchema),
  async (req, res) => {
    const result = await generateBucketSuggestions(req.body);
    res.json(result);
  },
);

aiRouter.post(
  '/proposals/weekly-review',
  validateBody(aiWeeklyReviewRequestSchema),
  async (req, res) => {
    const result = await generateWeeklyReviewSummary(req.body);
    res.json({
      proposal: {
        id: `prop-${Date.now().toString(36)}`,
        type: 'weekly_review',
        title: 'Weekly Supportive Review',
        summary: result.summary,
        status: 'pending',
        sourceMode: result.sourceMode,
        createdAt: new Date().toISOString(),
        items: [
          { id: 'rev-1', kind: 'insight', title: 'Celebrate one thing you showed up for', selected: true },
          { id: 'rev-2', kind: 'insight', title: 'Pick max 3 themes for next week (leave buffers)', selected: true },
        ],
      },
    });
  },
);
