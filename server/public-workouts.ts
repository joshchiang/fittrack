import { Router, Request, Response } from 'express';
import pool from './db';
import { RowDataPacket } from 'mysql2';

const router = Router();

// 取得所有公用菜單（不需認證）
router.get('/', async (_req: Request, res: Response) => {
  try {
    const [days] = await pool.execute<RowDataPacket[]>(
      'SELECT id, title, subtitle, rounds, rest_between_rounds, sort_order, schedule_days FROM public_workout_days ORDER BY sort_order',
    );

    const result = [];
    for (const day of days) {
      const [exercises] = await pool.execute<RowDataPacket[]>(
        'SELECT id, name, target, reps, duration, description, sort_order FROM public_exercises WHERE day_id = ? ORDER BY sort_order',
        [day.id],
      );
      result.push({
        id: day.id,
        title: day.title,
        subtitle: day.subtitle,
        rounds: day.rounds,
        restBetweenRounds: day.rest_between_rounds,
        sortOrder: day.sort_order,
        scheduleDays: day.schedule_days
          ? (typeof day.schedule_days === 'string' ? JSON.parse(day.schedule_days) : day.schedule_days)
          : undefined,
        isPublic: true,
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
    console.error('Get public workouts error:', err);
    res.status(500).json({ error: '伺服器錯誤' });
  }
});

export default router;
