import { Response } from 'express';
import { z } from 'zod';
import type { CitizenAuthenticatedRequest } from '../middleware/citizenAuth';
import { createCitizenHelpRequest } from '../services/citizenHelpService';
// Explicit null = GPS not supplied. Both coordinates or neither; no fake 0/0.
const citizenHelpSchema = z.object({
  requestType: z.string().trim().min(2).max(100), description: z.string().trim().min(5).max(5000),
  urgencyLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  latitude: z.number().finite().min(-90).max(90).nullable(), longitude: z.number().finite().min(-180).max(180).nullable(),
  locationText: z.string().trim().min(3).max(500)
}).strict().refine(v => (v.latitude === null) === (v.longitude === null),
  { message: 'Provide both coordinates or set both to null.', path: ['latitude'] });
export async function createCitizenHelpController(req: CitizenAuthenticatedRequest, res: Response) {
  if (!req.citizen) { res.status(401).json({ message: 'Citizen login required' }); return; }
  const parsed = citizenHelpSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ message: 'Please check the help request fields.', errors: parsed.error.flatten() }); return; }
  try { res.status(201).json(await createCitizenHelpRequest(req.citizen.citizenId, parsed.data)); }
  catch { console.error('CREATE CITIZEN HELP ERROR'); res.status(500).json({ message: 'Could not record the help request.' }); }
}
