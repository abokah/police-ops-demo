import { db } from '../config/db';

export async function listBackupMessages(backupRequestId: string) {
  const result = await db.query(
    `SELECT id, backup_request_id, sender_officer_id, message_text, sent_at
     FROM backup_request_messages
     WHERE backup_request_id = $1
     ORDER BY sent_at ASC`,
    [backupRequestId]
  );

  return result.rows;
}

export async function createBackupMessage(
  backupRequestId: string,
  senderOfficerId: string,
  messageText: string
) {
  const result = await db.query(
    `INSERT INTO backup_request_messages (
      backup_request_id,
      sender_officer_id,
      message_text,
      sent_at
    ) VALUES ($1, $2, $3, NOW())
    RETURNING *`,
    [backupRequestId, senderOfficerId, messageText]
  );

  return result.rows[0];
}