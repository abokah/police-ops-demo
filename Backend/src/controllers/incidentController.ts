import { Response } from 'express';
import { z } from 'zod';
import type {
  AuthenticatedRequest
} from '../middleware/auth';
import {
  createIncident,
  IncidentInputError,
  IncidentSubmissionConflictError
} from '../services/incidentService';

const partySchema = z.object({
  personId: z.string().uuid(),
  role: z.string().trim().min(1).max(100),
  notes: z.string().trim().max(2000).optional()
}).strict();

const incidentSchema = z.object({
  submissionId: z.string().uuid(),
  title: z.string().trim().min(3).max(200),
  incidentType: z.enum(['GENERAL', 'ACCIDENT']),
  description: z.string().trim().min(5).max(20000),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  locationText: z.string().trim().min(3).max(500),
  occurredAt: z.string().datetime({ offset: true })
    .transform((value) => new Date(value).toISOString()),
  draft: z.boolean().optional(),
  parties: z.array(partySchema).max(100).optional()
}).strict().superRefine((input, context) => {
  const seen = new Set<string>();

  for (const [index, party] of (input.parties ?? []).entries()) {
    const key = `${party.personId}:${party.role}`;

    if (seen.has(key)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['parties', index],
        message: 'The same person and role were linked twice.'
      });
    }

    seen.add(key);
  }
});

export async function createIncidentController(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  const parsed = incidentSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: 'Please check the incident fields.',
      errors: parsed.error.flatten()
    });
    return;
  }

  try {
    const outcome = await createIncident(
      req.user.userId,
      parsed.data
    );

    res.setHeader(
      'X-Submission-Replayed',
      String(outcome.replayed)
    );

    res.status(outcome.replayed ? 200 : 201)
      .json(outcome.incident);
  } catch (error) {
    if (error instanceof IncidentSubmissionConflictError) {
      res.status(409).json({ message: error.message });
      return;
    }

    if (error instanceof IncidentInputError) {
      res.status(400).json({ message: error.message });
      return;
    }

    console.error("BACKEND_INCIDENT_CONTROLLER_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not record the incident.'
    });
  }
}