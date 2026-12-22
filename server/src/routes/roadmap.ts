import { Router } from 'express';
import { z } from 'zod';
import { INITIAL_QUARTERLY_ROADMAP_2027 } from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { QuarterlyPlanModel } from '../models/index.js';

export const roadmapRouter = Router();

const updateQuarterSchema = z.object({
  theme: z.string().trim().min(1).max(160).optional(),
  priorities: z.array(z.string().trim().min(1).max(240)).max(12).optional(),
  monthlyTargets: z.array(z.string().trim().min(1).max(240)).max(6).optional(),
  isActiveFocus: z.boolean().optional(),
});

roadmapRouter.get('/quarters', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({ quarters: INITIAL_QUARTERLY_ROADMAP_2027 });
    return;
  }
  let docs = await QuarterlyPlanModel.find({ userId: req.userId }).sort({ quarterId: 1 });
  if (docs.length === 0) {
    await QuarterlyPlanModel.insertMany(
      INITIAL_QUARTERLY_ROADMAP_2027.map(({ id, ...q }) => ({ ...q, quarterId: id, userId: req.userId })),
    );
    docs = await QuarterlyPlanModel.find({ userId: req.userId }).sort({ quarterId: 1 });
  }
  res.json({
    quarters: docs.map((d) => ({
      id: d.quarterId,
      monthsLabel: d.monthsLabel,
      theme: d.theme,
      priorities: d.priorities,
      monthlyTargets: d.monthlyTargets,
      categories: d.categories,
      isActiveFocus: d.isActiveFocus,
    })),
  });
});

roadmapRouter.patch('/quarters/:quarter', requireAuth, validateBody(updateQuarterSchema), async (req: AuthedRequest, res) => {
  const quarterId = String(req.params.quarter).toUpperCase();
  if (!['Q1', 'Q2', 'Q3', 'Q4'].includes(quarterId)) {
    res.status(400).json({ error: 'Invalid quarter' });
    return;
  }
  if (req.body.isActiveFocus) {
    await QuarterlyPlanModel.updateMany({ userId: req.userId }, { $set: { isActiveFocus: false } });
  }
  const updated = await QuarterlyPlanModel.findOneAndUpdate(
    { userId: req.userId, quarterId },
    { $set: req.body },
    { new: true },
  );
  if (!updated) {
    res.status(404).json({ error: 'Quarter plan not found' });
    return;
  }
  res.json({ quarter: updated });
});
