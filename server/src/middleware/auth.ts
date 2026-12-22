import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { getDbStatus } from '../config/db.js';
import { UserModel } from '../models/index.js';
import { seedUserIfNeeded } from '../services/seedService.js';

export const AUTH_COOKIE = 'life_edit_token';
const SINGLE_USER_EMAIL = 'owner@lifeedit.local';
let cachedOwnerId: string | null = null;

export interface AuthedRequest extends Request {
  userId?: string;
}

export function signSessionToken(userId: string): string {
  if (!env.jwtSecret) {
    throw new Error('JWT_ACCESS_SECRET is required in production');
  }
  return jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: '7d' });
}

export async function resolveSingleUserOwnerId(): Promise<string | null> {
  if (getDbStatus().status !== 'connected') return null;
  if (cachedOwnerId) return cachedOwnerId;
  let owner = await UserModel.findOne({ email: SINGLE_USER_EMAIL });
  if (!owner) {
    const hash = await bcrypt.hash('single-user-local-owner', 10);
    owner = await UserModel.create({
      displayName: 'Life Edit Owner',
      email: SINGLE_USER_EMAIL,
      passwordHash: hash,
      timezone: 'Asia/Kolkata',
    });
  }
  await seedUserIfNeeded(String(owner._id));
  cachedOwnerId = String(owner._id);
  return cachedOwnerId;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = req.cookies?.[AUTH_COOKIE] as string | undefined;
  if (token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret) as { sub: string };
      req.userId = payload.sub;
      next();
      return;
    } catch {
      // Fall through to single-user mode if enabled
    }
  }

  if (env.singleUserMode) {
    void resolveSingleUserOwnerId()
      .then((ownerId) => {
        if (!ownerId) {
          res.status(503).json({ error: 'Database not connected' });
          return;
        }
        req.userId = ownerId;
        next();
      })
      .catch(() => res.status(500).json({ error: 'Failed to resolve workspace owner' }));
    return;
  }

  res.status(401).json({ error: 'Authentication required' });
}
