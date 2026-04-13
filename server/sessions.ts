import { Router, Response } from 'express';
import pool from './db';
import { AuthRequest, requireAuth } from './middleware';
import { RowDataPacket } from 'mysql2';

const router = Router();

// Get all sessions for current user
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, day_id, duration, rounds_completed, completed_exercises, session_date FROM workout_sessions WHERE user_id = ? ORDER BY session_date DESC',
      [req.userId],
    );
    const sessions = rows.map((r) => ({
      id: String(r.id),
      dayId: r.day_id,
      date: r.session_date,
      duration: r.duration,
      roundsCompleted: r.rounds_completed,
      completedExercises: typeof r.completed_exercises === 'string'
        ? JSON.parse(r.completed_exercises)
        : r.completed_exercises,
    }));
    res.json(sessions);
  } catch (err) {
    console.error('Get sessions error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Save a new session
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { dayId, duration, roundsCompleted, completedExercises } = req.body;
    await pool.execute(
      'INSERT INTO workout_sessions (user_id, day_id, duration, rounds_completed, completed_exercises) VALUES (?, ?, ?, ?, ?)',
      [req.userId, dayId, duration, roundsCompleted, JSON.stringify(completedExercises)],
    );
    res.status(201).json({ message: '紀錄已儲存' });
  } catch (err) {
    console.error('Save session error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

export default router;
