import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from './db';
import { seedDefaultWorkouts } from './seed-defaults';

// ── ESM __dirname ────────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── RSA Keys & Config ───────────────────────────────────────────
const PRIVATE_KEY = fs.readFileSync(path.resolve(__dirname, '../etc/private.pem'), 'utf-8');
const PUBLIC_KEY = fs.readFileSync(path.resolve(__dirname, '../etc/public.pem'), 'utf-8');
const BCRYPT_ROUNDS = 12;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// ── Request Body Types ──────────────────────────────────────────
interface RegisterBody {
  username: string;
  email: string;
  encryptedPassword: string;
  name?: string;
}

interface LoginBody {
  username: string;
  encryptedPassword: string;
}

// ── Crypto Helpers ──────────────────────────────────────────────

/** 解密前端 RSA-OAEP 加密的密碼 */
function decryptPassword(encryptedBase64: string): string {
  const buffer = Buffer.from(encryptedBase64, 'base64');
  return crypto
    .privateDecrypt(
      { key: PRIVATE_KEY, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
      buffer,
    )
    .toString('utf-8');
}

/** 密碼先做 SHA-256 再交給 bcrypt（避免超長密碼問題） */
function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/** 將明文密碼經 SHA-256 + bcrypt 雜湊 */
async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(sha256(plain), BCRYPT_ROUNDS);
}

/** 驗證明文密碼是否與 bcrypt 雜湊匹配 */
async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(sha256(plain), hash);
}

/** 簽發 JWT */
function signToken(userId: number, username: string): string {
  return jwt.sign({ sub: userId, username }, PRIVATE_KEY, {
    algorithm: 'RS256',
    expiresIn: JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

// ── Routes ──────────────────────────────────────────────────────
const router = Router();

/** 取得 RSA 公鑰（供前端加密密碼） */
router.get('/public-key', (_req: Request, res: Response) => {
  res.json({ publicKey: PUBLIC_KEY });
});

/** 註冊 */
router.post('/register', async (req: Request<unknown, unknown, RegisterBody>, res: Response) => {
  try {
    const { username, email, encryptedPassword, name } = req.body;

    if (!username || !email || !encryptedPassword) {
      res.status(400).json({ error: '缺少必要欄位' });
      return;
    }

    const plain = decryptPassword(encryptedPassword);
    const hashed = await hashPassword(plain);

    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO users (username, email, password, name) VALUES (?, ?, ?, ?)',
      [username, email, hashed, name || null],
    );

    await seedDefaultWorkouts(result.insertId);

    res.status(201).json({ message: '註冊成功' });
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: '使用者名稱或信箱已存在' });
      return;
    }
    console.error('Register error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

/** 登入 */
router.post('/login', async (req: Request<unknown, unknown, LoginBody>, res: Response) => {
  try {
    const { username, encryptedPassword } = req.body;

    if (!username || !encryptedPassword) {
      res.status(400).json({ error: '缺少必要欄位' });
      return;
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, username, password FROM users WHERE username = ? OR email = ?',
      [username, username],
    );

    if (rows.length === 0) {
      res.status(401).json({ error: '帳號或密碼錯誤' });
      return;
    }

    const user = rows[0];
    const plain = decryptPassword(encryptedPassword);

    if (!(await verifyPassword(plain, user.password))) {
      res.status(401).json({ error: '帳號或密碼錯誤' });
      return;
    }

    const token = signToken(user.id, user.username);
    await seedDefaultWorkouts(user.id);

    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

export default router;
