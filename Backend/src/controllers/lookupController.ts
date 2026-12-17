import { Request, Response } from 'express';
import { db } from '../config/db';

export async function listBackupSeverities(_req: Request, res: Response) {
  try {
    const result = await db.query(
      `SELECT code, label
       FROM backup_severity_lookup
       WHERE active = TRUE
       ORDER BY sort_order ASC`
    );

    res.json(result.rows);
  } catch (error: any) {
    console.error("BACKUP_SEVERITIES_UNAVAILABLE");
    res.status(500).json({ message: "Failed to load backup severities" });
  }
}

export async function listViolationCodes(_req: Request, res: Response) {
  try {
    const result = await db.query(
      `SELECT code, label, description, default_fine_amount, currency, points
       FROM violation_codes
       WHERE active = TRUE
       ORDER BY sort_order ASC`
    );

    res.json(result.rows);
  } catch (error: any) {
    console.error("VIOLATION_CODES_UNAVAILABLE");
    res.status(500).json({ message: "Failed to load violation codes" });
  }
}