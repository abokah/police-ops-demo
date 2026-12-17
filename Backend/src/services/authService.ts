import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../config/db';
import { env } from '../config/env';

export async function login(policeId: string, password: string) {
  if (
    typeof policeId !== 'string' ||
    typeof password !== 'string' ||
    !policeId.trim() ||
    !password
  ) {
    throw new Error('Invalid credentials');
  }

  const result = await db.query(
    `SELECT id, police_id, password_hash, role
     FROM officers
     WHERE police_id = $1
     LIMIT 1`,
    [policeId.trim()]
  );

  const officer = result.rows[0];

  if (!officer) {
    throw new Error('Invalid credentials');
  }

  const passwordOk = await bcrypt.compare(
    password,
    officer.password_hash
  );

  if (!passwordOk) {
    throw new Error('Invalid credentials');
  }

  if (!env.JWT_SECRET || env.JWT_SECRET === 'change-me-in-production') {
    throw new Error('Authentication secret is not configured safely.');
  }

  const token = jwt.sign(
    {
      userId: officer.id,
      role: officer.role,
      tokenType: 'OFFICER'
    },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: '12h',
      issuer: 'police-operations-api',
      audience: 'police-officer-app'
    }
  );

  return {
    token,
    officer: {
      id: officer.id,
      policeId: officer.police_id,
      role: officer.role
    }
  };
}