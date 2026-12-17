import { Request, Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth';
import { createPerson, searchPersons, PersonSubmissionConflictError } from '../services/personService';

// Blank DOB means absent; otherwise require a real YYYY-MM-DD calendar date.
function validDate(value: string): boolean {
  if (value === '') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
const optionalText = z.string().trim().optional();
const createPersonSchema = z.object({
  submissionId: z.string().uuid(),
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  middleName: optionalText,
  dateOfBirth: z.string().trim().refine(validDate, {
    message: 'Use a valid YYYY-MM-DD date, or leave it blank.'
  }).optional(),
  gender: optionalText,
  nationalIdNumber: optionalText,
  tin: optionalText,
  driverLicenseNumber: optionalText,
  primaryPhone: optionalText,
  addressLine: optionalText,
  city: optionalText,
  region: optionalText,
  country: optionalText
}).strict();
function databaseCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}
export async function searchPersonsController(req: Request, res: Response) {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    res.json(await searchPersons(query));
  } catch (error) {
    // Never log raw database details or person data.
    console.error('PERSON SEARCH ERROR', databaseCode(error) || 'UNKNOWN');
    res.status(500).json({ message: 'Failed to search persons.' });
  }
}
export async function createPersonController(req: AuthenticatedRequest, res: Response) {
  if (!req.user) { res.status(401).json({ message: 'Not authenticated' }); return; }
  const parsed = createPersonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      message: 'Check person fields and include a valid creation submission reference.',
      errors: parsed.error.flatten()
    });
    return;
  }
  try {
    // Identity comes from auth middleware, NEVER the request body.
    const outcome = await createPerson(req.user.userId, parsed.data);
    res.setHeader('X-Submission-Replayed', String(outcome.replayed));
    res.status(outcome.replayed ? 200 : 201).json(outcome.person);
  } catch (error) {
    if (error instanceof PersonSubmissionConflictError) {
      res.status(409).json({ message: error.message }); return;
    }
    const code = databaseCode(error);
    if (code === '23505') {
      res.status(409).json({ message: 'A record conflict occurred. Search existing people and review the saved creation request before retrying.' });
      return;
    }
    if (code === '22001' || code === '22007' || code === '22008' || code === '22P02') {
      res.status(400).json({ message: 'A person field exceeds the database limit or has an invalid format. Check the fields before retrying.' });
      return;
    }
    if (code === '23503') {
      res.status(409).json({ message: 'A referenced account or record changed. Review your officer session before retrying.' });
      return;
    }
    console.error('PERSON CREATION ERROR', code || 'UNKNOWN');
    res.status(500).json({ message: 'Person creation was not confirmed. Retain the same submission reference and details; do not create a replacement request blindly.' });
  }
}