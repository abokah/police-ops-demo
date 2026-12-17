import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { db } from '../config/db';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}

const officerClaimsSchema = z.object({
  userId: z.string().uuid(),
  role: z.string().min(1),
  tokenType: z.literal('OFFICER'),
  exp: z.number().int().positive(),
  iat: z.number().int()
});

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  // Do not retain any previously attached identity.
  req.user = undefined;

  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Missing bearer token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();

  if (!token) {
    res.status(401).json({ message: 'Missing bearer token' });
    return;
  }

  if (!env.JWT_SECRET || env.JWT_SECRET === 'change-me-in-production') {
    console.error('Officer authentication secret is not configured safely.');

    res.status(500).json({
      message: 'Authentication is temporarily unavailable.'
    });
    return;
  }

  let officerId: string;

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'police-operations-api',
      audience: 'police-officer-app'
    });

    const claims = officerClaimsSchema.safeParse(decoded);

    if (!claims.success) {
      res.status(401).json({ message: 'Invalid token' });
      return;
    }

    officerId = claims.data.userId;
  } catch {
    res.status(401).json({ message: 'Invalid token' });
    return;
  }

  let officer: { id: string; role: string } | undefined;

  try {
    const result = await db.query(
      `SELECT id, role
       FROM officers
       WHERE id = $1
       LIMIT 1`,
      [officerId]
    );

    officer = result.rows[0];
  } catch (error) {
    console.error("BACKEND_AUTH_UNAVAILABLE_1");

    res.status(503).json({
      message: 'Authentication is temporarily unavailable.'
    });
    return;
  }

  if (!officer || typeof officer.role !== 'string' || !officer.role) {
    res.status(401).json({ message: 'Invalid token' });
    return;
  }

  req.user = {
    userId: officer.id,
    role: officer.role
  };

  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  if (req.user.role !== 'ADMIN') {
    res.status(403).json({ message: 'Admin access required' });
    return;
  }

  next();
}