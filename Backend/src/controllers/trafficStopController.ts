// TRAFFIC_CITATION_SHOWCASE_V1: no fake coordinates; existing replay preserved.
import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createTrafficStop,
  TrafficStopInputError,
  SubmissionConflictError
} from '../services/trafficStopService';

const trafficStopSchema = z.object({
  submissionId: z.string().uuid(),
  stopReason: z.string().trim().min(3),
  locationText: z.string().trim().min(3),
  latitude: z.number().finite().min(-90).max(90).nullable(),
  longitude: z.number().finite().min(-180).max(180).nullable(),
  driverName: z.string().trim().min(2),
  vehiclePlate: z.string().trim().min(2),
  violationCode: z.string().trim().min(1),
  issueType: z.enum(['WARNING', 'CITATION']),
  driverPersonId: z.string().uuid().optional()
}).strict().refine(value => (value.latitude === null) === (value.longitude === null), {
  message: 'Provide both coordinates or set both to null.', path: ['latitude']
});

export async function createTrafficStopController(
  req: AuthenticatedRequest,
  res: Response
) {
  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated' });
    return;
  }

  const parsed = trafficStopSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: 'Please check the traffic-stop fields.',
      errors: parsed.error.flatten()
    });
    return;
  }

  try {
    const outcome = await createTrafficStop(
      req.user.userId,
      parsed.data
    );

    res.setHeader(
      'X-Submission-Replayed',
      String(outcome.replayed)
    );

    res.status(outcome.replayed ? 200 : 201).json(outcome.result);
  } catch (error) {
    if (error instanceof SubmissionConflictError) {
      res.status(409).json({ message: error.message });
      return;
    }

    if (error instanceof TrafficStopInputError) {
      res.status(400).json({ message: error.message });
      return;
    }

    console.error("BACKEND_TRAFFIC_STOP_CONTROLLER_UNAVAILABLE_1");

    res.status(500).json({
      message: 'Could not save the traffic stop and citation.'
    });
  }
}