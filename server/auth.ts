import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './db';
import { RowDataPacket } from 'mysql2';

const router = Router();

// ESM __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load RSA keys
const PRIVATE_KEY = fs.readFileSync(path.resolve(__dirname, '../etc/private.pem'), 'utf-8');
const PUBLIC_KEY = fs.readFileSync(path.resolve(__dirname, '../etc/public.pem'), 'utf-8');

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// --- Helpers ---

/** Decrypt RSA-OAEP encrypted password from client */
function decryptPassword(encryptedBase64: string): string {
  const buffer = Buffer.from(encryptedBase64, 'base64');
  const decrypted = crypto.privateDecrypt(
    {
      key: PRIVATE_KEY,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: 'sha256',
    },
    buffer,
  );
  return decrypted.toString('utf-8');
}

/** SHA-256 hash of plaintext password before bcrypt */
function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function signToken(userId: number, username: string): string {
  return jwt.sign({ sub: userId, username }, PRIVATE_KEY, {
    algorithm: 'RS256',
    expiresIn: JWT_EXPIRES_IN as string,
  } as jwt.SignOptions);
}

// --- Public key endpoint (for client-side RSA-OAEP encryption) ---
router.get('/public-key', (_req: Request, res: Response) => {
  res.json({ publicKey: PUBLIC_KEY });
});

// --- Register ---
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { username, email, encryptedPassword, name } = req.body;

    if (!username || !email || !encryptedPassword) {
      res.status(400).json({ error: '缺少必要欄位' });
      return;
    }

    // Decrypt → SHA-256 → bcrypt
    const plainPassword = decryptPassword(encryptedPassword);
    const sha256Hash = sha256(plainPassword);
    const bcryptHash = await bcrypt.hash(sha256Hash, 12);

    await pool.execute(
      'INSERT INTO users (username, email, password, name) VALUES (?, ?, ?, ?)',
      [username, email, bcryptHash, name || null],
    );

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

// --- Login ---
router.post('/login', async (req: Request, res: Response) => {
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
    const plainPassword = decryptPassword(encryptedPassword);
    const sha256Hash = sha256(plainPassword);
    const valid = await bcrypt.compare(sha256Hash, user.password);

    if (!valid) {
      res.status(401).json({ error: '帳號或密碼錯誤' });
      return;
    }

    const token = signToken(user.id, user.username);
    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

export { PUBLIC_KEY };
export default router;
