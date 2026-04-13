import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_KEY = fs.readFileSync(path.resolve(__dirname, '../etc/public.pem'), 'utf-8');

export interface AuthRequest extends Request {
  userId?: number;
  username?: string;
}

/** Verify JWT token from Authorization header */
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: '未提供認證令牌' });
    return;
  }

  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, PUBLIC_KEY, { algorithms: ['RS256'] }) as unknown as {
      sub: number;
      username: string;
    };
    req.userId = payload.sub;
    req.username = payload.username;
    next();
  } catch {
    res.status(401).json({ error: '認證令牌無效或已過期' });
  }
}
