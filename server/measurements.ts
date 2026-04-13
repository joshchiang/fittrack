import { Router, Response } from 'express';
import pool from './db';
import { AuthRequest, requireAuth } from './middleware';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

const router = Router();

// Get body profile (height, gender)
router.get('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT height, gender, birth_date FROM user_profiles WHERE user_id = ?',
      [req.userId],
    );
    if (rows.length === 0) {
      res.json({ height: null, gender: null, birthDate: null });
      return;
    }
    res.json({ height: rows[0].height, gender: rows[0].gender, birthDate: rows[0].birth_date });
  } catch (err) {
    console.error('Get body profile error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Update body profile
router.put('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { height, gender, birthDate } = req.body;
    const [existing] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM user_profiles WHERE user_id = ?',
      [req.userId],
    );
    if (existing.length === 0) {
      await pool.execute(
        'INSERT INTO user_profiles (user_id, height, gender, birth_date) VALUES (?, ?, ?, ?)',
        [req.userId, height || null, gender || null, birthDate || null],
      );
    } else {
      await pool.execute(
        'UPDATE user_profiles SET height = ?, gender = ?, birth_date = ? WHERE user_id = ?',
        [height || null, gender || null, birthDate || null, req.userId],
      );
    }
    res.json({ message: '已更新' });
  } catch (err) {
    console.error('Update body profile error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Get all measurements (newest first)
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, measure_date, weight, body_fat, visceral_fat, muscle_mass FROM body_measurements WHERE user_id = ? ORDER BY measure_date DESC',
      [req.userId],
    );
    res.json(rows.map(r => ({
      id: r.id,
      date: r.measure_date,
      weight: r.weight,
      bodyFat: r.body_fat,
      visceralFat: r.visceral_fat,
      muscleMass: r.muscle_mass,
    })));
  } catch (err) {
    console.error('Get measurements error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Add or update measurement for a date (upsert)
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { date, weight, bodyFat, visceralFat, muscleMass } = req.body;
    if (!date) {
      res.status(400).json({ error: '請提供日期' });
      return;
    }

    await pool.execute(
      `INSERT INTO body_measurements (user_id, measure_date, weight, body_fat, visceral_fat, muscle_mass)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE weight = VALUES(weight), body_fat = VALUES(body_fat), visceral_fat = VALUES(visceral_fat), muscle_mass = VALUES(muscle_mass)`,
      [req.userId, date, weight || null, bodyFat || null, visceralFat || null, muscleMass || null],
    );
    res.status(201).json({ message: '已記錄' });
  } catch (err) {
    console.error('Save measurement error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Delete a measurement
router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM body_measurements WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId],
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ error: '找不到此紀錄' });
      return;
    }
    res.json({ message: '已刪除' });
  } catch (err) {
    console.error('Delete measurement error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

export default router;
