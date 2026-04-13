import { Router, Response } from 'express';
import pool from './db';
import { AuthRequest, requireAuth } from './middleware';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

const router = Router();

// Get all custom workout days for current user (with exercises)
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const [days] = await pool.execute<RowDataPacket[]>(
      'SELECT id, title, subtitle, rounds, rest_between_rounds, sort_order, schedule_days FROM custom_workout_days WHERE user_id = ? ORDER BY sort_order',
      [req.userId],
    );

    const result = [];
    for (const day of days) {
      const [exercises] = await pool.execute<RowDataPacket[]>(
        'SELECT id, name, target, reps, duration, description, sort_order FROM custom_exercises WHERE day_id = ? ORDER BY sort_order',
        [day.id],
      );
      result.push({
        id: day.id,
        title: day.title,
        subtitle: day.subtitle,
        rounds: day.rounds,
        restBetweenRounds: day.rest_between_rounds,
        sortOrder: day.sort_order,
        scheduleDays: day.schedule_days ? (typeof day.schedule_days === 'string' ? JSON.parse(day.schedule_days) : day.schedule_days) : undefined,
        exercises: exercises.map((e) => ({
          id: String(e.id),
          name: e.name,
          target: e.target,
          reps: e.reps || undefined,
          duration: e.duration || undefined,
          description: e.description || undefined,
        })),
      });
    }

    res.json(result);
  } catch (err) {
    console.error('Get custom workouts error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Create a new custom workout day
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { title, subtitle, rounds, restBetweenRounds, exercises, scheduleDays } = req.body;

    if (!title || !exercises || !Array.isArray(exercises) || exercises.length === 0) {
      res.status(400).json({ error: '請提供標題和至少一個動作' });
      return;
    }

    // Get next sort order
    const [maxRows] = await pool.execute<RowDataPacket[]>(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM custom_workout_days WHERE user_id = ?',
      [req.userId],
    );
    const nextOrder = maxRows[0].next_order;

    const [dayResult] = await pool.execute<ResultSetHeader>(
      'INSERT INTO custom_workout_days (user_id, title, subtitle, rounds, rest_between_rounds, sort_order, schedule_days) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.userId, title, subtitle || '', rounds || 4, restBetweenRounds || 60, nextOrder, scheduleDays ? JSON.stringify(scheduleDays) : null],
    );
    const dayId = dayResult.insertId;

    // Insert exercises
    for (let i = 0; i < exercises.length; i++) {
      const ex = exercises[i];
      await pool.execute(
        'INSERT INTO custom_exercises (day_id, name, target, reps, duration, description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [dayId, ex.name, ex.target, ex.reps || null, ex.duration || null, ex.description || null, i],
      );
    }

    res.status(201).json({ id: dayId, message: '自訂菜單已建立' });
  } catch (err) {
    console.error('Create custom workout error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Update a custom workout day
router.put('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const dayId = Number(req.params.id);
    const { title, subtitle, rounds, restBetweenRounds, exercises, scheduleDays } = req.body;

    // Verify ownership
    const [owned] = await pool.execute<RowDataPacket[]>(
      'SELECT id FROM custom_workout_days WHERE id = ? AND user_id = ?',
      [dayId, req.userId],
    );
    if (owned.length === 0) {
      res.status(404).json({ error: '找不到此菜單' });
      return;
    }

    await pool.execute(
      'UPDATE custom_workout_days SET title = ?, subtitle = ?, rounds = ?, rest_between_rounds = ?, schedule_days = ? WHERE id = ?',
      [title, subtitle || '', rounds || 4, restBetweenRounds || 60, scheduleDays ? JSON.stringify(scheduleDays) : null, dayId],
    );

    // Replace exercises: delete old, insert new
    await pool.execute('DELETE FROM custom_exercises WHERE day_id = ?', [dayId]);
    for (let i = 0; i < exercises.length; i++) {
      const ex = exercises[i];
      await pool.execute(
        'INSERT INTO custom_exercises (day_id, name, target, reps, duration, description, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [dayId, ex.name, ex.target, ex.reps || null, ex.duration || null, ex.description || null, i],
      );
    }

    res.json({ message: '菜單已更新' });
  } catch (err) {
    console.error('Update custom workout error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

// Delete a custom workout day
router.delete('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const dayId = Number(req.params.id);
    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM custom_workout_days WHERE id = ? AND user_id = ?',
      [dayId, req.userId],
    );
    if (result.affectedRows === 0) {
      res.status(404).json({ error: '找不到此菜單' });
      return;
    }
    res.json({ message: '菜單已刪除' });
  } catch (err) {
    console.error('Delete custom workout error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

export default router;
