// VEHICLE_DEMO_REGISTER_MVP_V1
// NEW: Backend/src/routes/vehicleRoutes.ts
// Intended mount: /api/v1/vehicles. Do not alter app.ts blindly; inspect it first.
// Requires migration 028 and vehicleService.ts. Isolated test database only.
// GET /search?countryCode=GM&plate=...&jurisdiction=...&limit=20&offset=0
// OR GET /search?vinOrChassisNumber=... . All supplied filters combine with AND.
// GET /:vehicleId -- synthetic candidate details, not official verification.
// POST / -- explicit creation reference + reviewed synthetic fields and reason.
// Actor comes exclusively from requireAuth; never from query/body.
// POST returns the saved vehicle snapshot with 201 on first response AND replay.
// X-Submission-Replayed differentiates them. A replay is NOT a second insert.
// No update/delete/ownership/traffic-stop-link/automatic-retry functionality.
import { Router, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import type { AuthenticatedRequest } from '../middleware/auth';
import {
  createDemoVehicle, getDemoVehicle, searchDemoVehicles, VehicleServiceError
} from '../services/vehicleService';

const router = Router();
router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
router.use(requireAuth);

type DatabaseFailure = { code?: unknown; constraint?: unknown };
function failure(res: Response, error: unknown, writing: boolean): void {
  if (error instanceof VehicleServiceError) {
    res.status(error.status).json({ message: error.message });
    return;
  }
  const e = error as DatabaseFailure | null;
  const code = typeof e?.code === 'string' ? e.code : '';
  if (code === '23505') {
    res.status(409).json({ message: e?.constraint === 'vehicle_demo_plate_scope_unique'
      ? 'A demo plate record already exists for this country and jurisdiction. Search and review it; do not create a replacement or assume verified identity.'
      : 'A creation reference or record conflict occurred. Retain the original reference and unchanged fields; review before another attempt.' });
    return;
  }
  if (code === '23503') {
    res.status(409).json({ message: 'An account or referenced record changed. Review the officer session before continuing.' });
    return;
  }
  if (['23514', '23502', '22001', '22007', '22008', '22P02', '22003'].includes(code)) {
    res.status(400).json({ message: 'Vehicle fields failed validation. Check lengths, year, country label and required fields. Only synthetic demonstration records are supported.' });
    return;
  }
  if (['40001', '40P01', '55P03'].includes(code)) {
    res.status(409).json({ message: writing
      ? 'A concurrent request conflicted or timed out waiting. Retain the same creation reference and unchanged fields; no automatic retry or replacement reference is permitted.'
      : 'The lookup conflicted with another database operation. Review the current session and search again explicitly.' });
    return;
  }
  if (['42P01', '42703', '42883'].includes(code)) {
    res.status(503).json({ message: 'Vehicle demonstration schema is unavailable. Verify the intended test database and migration 028; do not apply migrations blindly.' });
    return;
  }
  // Log only a fixed label and bounded error code. Never log raw errors,
  // SQL, authorization headers, connection settings, plates or request bodies.
  const safeCode = /^[0-9A-Z]{5}$/.test(code) ? code : 'UNKNOWN';
  console.error('VEHICLE DEMO API FAILURE', safeCode);
  res.status(503).json({ message: writing
    ? 'Vehicle creation was not confirmed. Retain the original submission reference and unchanged reviewed fields. Do not create a replacement blindly.'
    : 'Vehicle lookup is temporarily unavailable. No record changes were requested by this lookup.' });
}

// Register the static path before the vehicle-reference route.
router.get('/search', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const page = await searchDemoVehicles(req.user?.userId, req.query);
    res.json(page);
  } catch (error) { failure(res, error, false); }
});

router.get('/:vehicleId', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const vehicle = await getDemoVehicle(req.user?.userId, req.params.vehicleId);
    res.json(vehicle);
  } catch (error) { failure(res, error, false); }
});

router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const outcome = await createDemoVehicle(req.user?.userId, req.body);
    res.setHeader('X-Submission-Replayed', String(outcome.replayed));
    res.status(201).json(outcome.vehicle);
  } catch (error) { failure(res, error, true); }
});

export default router;
