import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import {
  createBackupMessage,
  listBackupMessages
} from '../services/backupMessageService';

const createMessageSchema = z.object({
  backupRequestId: z.string().min(1),
  messageText: z.string().min(1)
});

export async function listBackupMessagesController(req: Request, res: Response) {
  try {
   const backupRequestId = req.params.backupRequestId;

if (typeof backupRequestId !== 'string') {
  res.status(400).json({
    message: 'Invalid backup request reference.'
  });
  return;
}

const parsedId = z.string().uuid().safeParse(backupRequestId);

if (!parsedId.success) {
  res.status(400).json({
    message: 'Invalid backup request reference.'
  });
  return;
}

const messages = await listBackupMessages(parsedId.data);
    res.json(messages);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Failed to load messages' });
  }
}

export async function createBackupMessageController(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const parsed = createMessageSchema.parse(req.body);

    const message = await createBackupMessage(
      parsed.backupRequestId,
      req.user!.userId,
      parsed.messageText
    );

    res.status(201).json(message);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: error.message || 'Failed to send message' });
  }
}