import { Request, Response } from 'express';
import { login } from '../services/authService';

export async function loginController(req: Request, res: Response) {
  try {
    const { policeId, password } = req.body;
    const data = await login(policeId, password);
    res.json(data);
  } catch {
    res.status(401).json({ message: 'Invalid credentials' });
  }
}