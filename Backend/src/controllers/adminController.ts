import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth';
import { Request, Response } from 'express';
import { db } from '../config/db';

const helpRequestPagingSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0)
}).strict();
const helpStatusSchema = z.enum(['OPEN', 'ACKNOWLEDGED', 'EN_ROUTE', 'ARRIVED', 'CLOSED']);
type HelpStatus = z.infer<typeof helpStatusSchema>;
const helpNextStatus: Record<HelpStatus, HelpStatus | null> = {
  OPEN: 'ACKNOWLEDGED', ACKNOWLEDGED: 'EN_ROUTE', EN_ROUTE: 'ARRIVED', ARRIVED: 'CLOSED', CLOSED: null
};
const helpStatusChangeSchema = z.object({ expectedStatus: helpStatusSchema, status: helpStatusSchema }).strict();
const helpColumns = 'id, request_number, urgency_level, request_type, description, latitude, longitude, location_text, status, created_at, updated_at';
export async function listAdminHelpRequests(req: Request, res: Response) {
  const parsed = helpRequestPagingSchema.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ message: 'Invalid pagination values.' }); return; }
  try {
    const result = await db.query('SELECT ' + helpColumns + ' FROM public.help_requests ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2',
      [parsed.data.limit, parsed.data.offset]);
    res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('Vary', 'Authorization');
    res.json(result.rows); // Preserve existing array response; bounded pages now.
  } catch { console.error('LIST ADMIN HELP ERROR'); res.status(500).json({ message: 'Could not load help requests.' }); }
}
export async function updateAdminHelpRequestStatus(req: AuthenticatedRequest, res: Response) {
  if (!req.user) { res.status(401).json({ message: 'Missing bearer token' }); return; }
  const id = z.string().uuid().safeParse(req.params.requestId);
  const parsed = helpStatusChangeSchema.safeParse(req.body);
  if (!id.success || !parsed.success) { res.status(400).json({ message: 'Check the request reference and status fields.' }); return; }
  const { expectedStatus, status } = parsed.data;
  if (helpNextStatus[expectedStatus] !== status) { res.status(400).json({ message: 'Only the next workflow step is allowed.' }); return; }
  try {
    // Atomic compare-and-set of status. Never silently overwrite a newer status.
    // Recheck actual ADMIN role in the UPDATE statement, not a JWT role claim.
    // Timestamp keeps existing PostgreSQL session semantics; no UTC conversion.
    const result = await db.query('UPDATE public.help_requests h SET status=$3, updated_at=NOW() '
      + 'WHERE h.id=$1::uuid AND h.status=$2 AND EXISTS (SELECT 1 FROM public.officers o WHERE o.id=$4::uuid AND o.role=\'ADMIN\') '
      + 'RETURNING ' + helpColumns, [id.data, expectedStatus, status, req.user.userId]);
    if (result.rowCount !== 1) {
      const check = await db.query('SELECT EXISTS (SELECT 1 FROM public.officers WHERE id=$1::uuid AND role=\'ADMIN\') AS admin, '
        + 'EXISTS (SELECT 1 FROM public.help_requests WHERE id=$2::uuid) AS present', [req.user.userId, id.data]);
      if (check.rows[0]?.admin !== true) { res.status(403).json({ message: 'Admin access required' }); return; }
      if (check.rows[0]?.present !== true) { res.status(404).json({ message: 'Help request not found.' }); return; }
      res.status(409).json({ message: 'Request status changed. Refresh and review before trying another action.' }); return;
    }
    res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('Vary', 'Authorization');
    res.json(result.rows[0]);
  } catch { console.error('UPDATE ADMIN HELP STATUS ERROR'); res.status(500).json({ message: 'Could not confirm the status change. Refresh before any further action.' }); }
}

export async function listAdminIncidents(_req: Request, res: Response) {
  try {
    const result = await db.query(
      `SELECT *
       FROM incidents
       ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Failed to load incidents' });
  }
}

export async function listAdminBackupRequests(_req: Request, res: Response) {
  try {
    const result = await db.query(
      `SELECT *
       FROM backup_requests
       ORDER BY requested_at DESC`
    );
    res.json(result.rows);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Failed to load backup requests' });
  }
}
