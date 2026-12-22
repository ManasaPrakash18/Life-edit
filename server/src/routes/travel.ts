import { Router } from 'express';
import {
  INITIAL_TRAVEL_WISHLIST,
  createTravelTripSchema,
  updateTravelTripSchema,
} from '@life-edit/shared';
import { getDbStatus } from '../config/db.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { TravelTripModel } from '../models/index.js';

export const travelRouter = Router();

function serializeTrip(doc: {
  _id: unknown;
  destination: string;
  country: string;
  datesLabel?: string | null;
  estimatedBudgetInr: number;
  allocatedBudgetInr: number;
  status: string;
  isInternational: boolean;
  notes?: string | null;
  itinerary?: Array<{ id: string; dayLabel: string; title: string; notes?: string | null }>;
  checklists?: Array<{ id: string; group: string; text: string; done: boolean }>;
  createdAt?: Date;
}) {
  return {
    id: String(doc._id),
    destination: doc.destination,
    country: doc.country,
    datesLabel: doc.datesLabel ?? undefined,
    estimatedBudgetInr: doc.estimatedBudgetInr ?? 0,
    allocatedBudgetInr: doc.allocatedBudgetInr ?? 0,
    status: doc.status,
    isInternational: doc.isInternational,
    notes: doc.notes ?? undefined,
    itinerary: (doc.itinerary ?? []).map((d) => ({
      id: d.id,
      dayLabel: d.dayLabel,
      title: d.title,
      notes: d.notes ?? undefined,
    })),
    checklists: (doc.checklists ?? []).map((c) => ({
      id: c.id,
      group: c.group,
      text: c.text,
      done: c.done,
    })),
    createdAt: doc.createdAt ? doc.createdAt.toISOString() : new Date().toISOString(),
  };
}

travelRouter.get('/trips', requireAuth, async (req: AuthedRequest, res) => {
  if (getDbStatus().status !== 'connected') {
    res.json({
      synced: false,
      trips: INITIAL_TRAVEL_WISHLIST.map((t) => ({
        ...t,
        createdAt: new Date().toISOString(),
      })),
    });
    return;
  }

  let docs = await TravelTripModel.find({ userId: req.userId }).sort({ createdAt: 1 });
  if (docs.length === 0) {
    await TravelTripModel.insertMany(
      INITIAL_TRAVEL_WISHLIST.map((t) => ({
        userId: req.userId,
        tripKey: t.id,
        destination: t.destination,
        country: t.country,
        datesLabel: t.datesLabel,
        estimatedBudgetInr: t.estimatedBudgetInr,
        allocatedBudgetInr: t.allocatedBudgetInr,
        status: t.status,
        isInternational: t.isInternational,
        notes: t.notes,
        itinerary: t.itinerary,
        checklists: t.checklists,
      })),
    );
    docs = await TravelTripModel.find({ userId: req.userId }).sort({ createdAt: 1 });
  }

  res.json({
    synced: true,
    trips: docs.map((d) => serializeTrip(d)),
  });
});

travelRouter.post(
  '/trips',
  requireAuth,
  validateBody(createTravelTripSchema),
  async (req: AuthedRequest, res) => {
    const created = await TravelTripModel.create({
      ...req.body,
      userId: req.userId,
    });
    res.status(201).json({ trip: serializeTrip(created) });
  },
);

travelRouter.patch(
  '/trips/:id',
  requireAuth,
  validateBody(updateTravelTripSchema),
  async (req: AuthedRequest, res) => {
    const updated = await TravelTripModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: req.body },
      { new: true },
    );
    if (!updated) {
      res.status(404).json({ error: 'Trip not found' });
      return;
    }
    res.json({ trip: serializeTrip(updated) });
  },
);

travelRouter.delete('/trips/:id', requireAuth, async (req: AuthedRequest, res) => {
  await TravelTripModel.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  res.json({ ok: true });
});
