import { Response } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import type { AuthenticatedRequest } from '../middleware/auth';

function validCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime())
    && date.toISOString().slice(0, 10) === value;
}

const optionalFilter = (max: number) =>
  z.string().trim().max(max)
    .transform(value => value || undefined)
    .optional();

const pageNumber = (maximum: number) =>
  z.string().regex(/^(0|[1-9]\d*)$/)
    .transform(Number)
    .refine(value => Number.isSafeInteger(value) && value <= maximum);

const searchSchema = z.object({
  firstName: optionalFilter(200),
  lastName: optionalFilter(200),
  middleName: optionalFilter(200),
  dateOfBirth: z.string().trim()
    .refine(value => value === '' || validCalendarDate(value))
    .transform(value => value || undefined)
    .optional(),
  nationalIdNumber: optionalFilter(200),
  driverLicenseNumber: optionalFilter(200),
  tin: optionalFilter(200),
  primaryPhone: optionalFilter(100),
  city: optionalFilter(200),
  limit: pageNumber(50).refine(value => value >= 1).optional(),
  offset: pageNumber(10000).optional()
}).strict().refine(input =>
  Boolean(
    input.firstName || input.lastName || input.middleName
    || input.dateOfBirth || input.nationalIdNumber
    || input.driverLicenseNumber || input.tin
    || input.primaryPhone || input.city
  ), { message: 'Enter at least one search filter.' }
);

// Treat %, _ and backslash as literal search characters.
function literalContains(value: string): string {
  return `%${value.replace(/[\\%_]/g, character => '\\' + character)}%`;
}

export async function advancedPersonSearchController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');

  if (!req.user) {
    res.status(401).json({ message: 'Not authenticated.' });
    return;
  }

  const parsed = searchSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      message: 'Enter at least one valid filter. Use YYYY-MM-DD for date of birth, limit 1-50, and offset 0-10000. Unsupported or repeated fields are not accepted.'
    });
    return;
  }

  const input = parsed.data;
  const limit = input.limit ?? 20;
  const offset = input.offset ?? 0;
  const values: unknown[] = [];
  const conditions: string[] = [];

  function parameter(value: unknown): string {
    values.push(value);
    return `$${values.length}`;
  }

  // Column names below are fixed in source, never supplied by the caller.
  const partialFilters = [
    ['first_name', input.firstName],
    ['last_name', input.lastName],
    ['middle_name', input.middleName],
    ['city', input.city]
  ] as const;

  for (const [column, value] of partialFilters) {
    if (value !== undefined) {
      conditions.push(
        `p.${column} ILIKE ${parameter(literalContains(value))} ESCAPE E'\\\\'`
      );
    }
  }

  // Exact, case-insensitive identifier matching; punctuation is preserved.
  const exactFilters = [
    ['national_id_number', input.nationalIdNumber],
    ['driver_license_number', input.driverLicenseNumber],
    ['tin', input.tin],
    ['primary_phone', input.primaryPhone]
  ] as const;

  for (const [column, value] of exactFilters) {
    if (value !== undefined) {
      conditions.push(`LOWER(p.${column}) = LOWER(${parameter(value)}::text)`);
    }
  }

  if (input.dateOfBirth !== undefined) {
    conditions.push(`p.date_of_birth = ${parameter(input.dateOfBirth)}::date`);
  }

  // Fetch one extra row to identify another page without claiming a total.
  const limitParameter = parameter(limit + 1);
  const offsetParameter = parameter(offset);

  try {
    const result = await db.query(
      `SELECT p.*,
              to_char(p.date_of_birth, 'YYYY-MM-DD') AS date_of_birth
       FROM public.persons p
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT ${limitParameter} OFFSET ${offsetParameter}`,
      values
    );

    const hasMore = result.rows.length > limit;
    const items = result.rows.slice(0, limit);
    const nextOffset = offset + limit;

    res.json({
      items,
      limit,
      offset,
      hasMore,
      nextOffset: hasMore && nextOffset <= 10000 ? nextOffset : null,
      refinementRequired: hasMore && nextOffset > 10000
    });
  } catch {
    // Do not log search terms, person records, SQL or connection details.
    console.error('ADVANCED PERSON SEARCH FAILED');
    res.status(503).json({
      message: 'Advanced search is unavailable. No person records were changed.'
    });
  }
}