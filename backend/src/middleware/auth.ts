import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest, AuthUser } from '../types';
import { query } from '../config/database';
import { parsePositiveInt } from '../utils/http';

const JWT_ISSUER = 'lumiere-jewelry-api';
const JWT_AUDIENCE = 'lumiere-jewelry-app';
const FORBIDDEN_SECRETS = new Set([
  'replace-this-with-a-long-random-secret',
  'secret',
  'changeme',
  'your-secret-key'
]);

function getJwtSecret(): string {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (!secret || secret.length < 24 || FORBIDDEN_SECRETS.has(secret)) {
    throw new Error('JWT_SECRET must be configured with a strong secret (>= 24 characters)');
  }
  return secret;
}

// Fail fast on startup if JWT_SECRET is missing or weak.
getJwtSecret();

export function signToken(user: AuthUser): string {
  return jwt.sign({ uid: user.id }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: '7d',
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE
  });
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'กรุณาเข้าสู่ระบบ' });
    }
    const token = header.slice(7).trim();
    if (!token || token.length > 2048) {
      return res.status(401).json({ message: 'Token ไม่ถูกต้องหรือหมดอายุ' });
    }

    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    }) as { uid?: unknown };

    const uid = parsePositiveInt(decoded.uid, Number.MAX_SAFE_INTEGER);
    if (!uid) {
      return res.status(401).json({ message: 'Token ไม่ถูกต้องหรือหมดอายุ' });
    }

    const rows: any[] = await query(
      'SELECT id, full_name, email, phone, role FROM users WHERE id=?',
      [uid]
    );
    if (!rows.length) {
      return res.status(401).json({ message: 'ไม่พบบัญชีผู้ใช้' });
    }
    req.user = rows[0];
    next();
  } catch {
    return res.status(401).json({ message: 'Token ไม่ถูกต้องหรือหมดอายุ' });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'ไม่มีสิทธิ์ผู้ดูแล' });
  }
  next();
}
