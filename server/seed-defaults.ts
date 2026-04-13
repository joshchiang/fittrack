import pool from './db';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

interface DefaultExercise {
  name: string;
  target: string;
  reps?: string;
  duration?: number;
}

interface DefaultWorkout {
  title: string;
  subtitle: string;
  rounds: number;
  restBetweenRounds: number;
  scheduleDays: number[];
  exercises: DefaultExercise[];
}

const DEFAULT_WORKOUTS: DefaultWorkout[] = [
  {
    title: 'Day 1: 全身＋代謝',
    subtitle: '偏燃脂 + 基礎肌力',
    rounds: 4,
    restBetweenRounds: 60,
    scheduleDays: [1], // 週一
    exercises: [
      { name: '深蹲 (徒手)', target: '15次', reps: '15' },
      { name: '伏地挺身', target: '10-15次', reps: '12' },
      { name: '登山者 (Mountain Climber)', target: '30秒', duration: 30 },
      { name: '臀橋', target: '15次', reps: '15' },
      { name: '平板支撐 (Plank)', target: '30-45秒', duration: 45 },
    ],
  },
  {
    title: 'Day 2: 上半身＋核心',
    subtitle: '強化胸、手臂、核心',
    rounds: 4,
    restBetweenRounds: 60,
    scheduleDays: [3], // 週三
    exercises: [
      { name: '伏地挺身 (可抬腳)', target: '8-12次', reps: '10' },
      { name: '窄距伏地挺身', target: '6-10次', reps: '8' },
      { name: '反向撐椅 (Dips)', target: '10-12次', reps: '11' },
      { name: '仰臥抬腿', target: '12-15次', reps: '13' },
      { name: '俄羅斯轉體 (Russian Twist)', target: '20次', reps: '20' },
    ],
  },
  {
    title: 'Day 3: 下半身＋爆發',
    subtitle: '提升代謝、降低內臟脂肪',
    rounds: 4,
    restBetweenRounds: 60,
    scheduleDays: [0], // 週日
    exercises: [
      { name: '弓箭步', target: '12次/腳', reps: '24' },
      { name: '跳深蹲', target: '10次', reps: '10' },
      { name: '單腳臀橋', target: '10次/腳', reps: '20' },
      { name: '高抬腿跑', target: '30秒', duration: 30 },
      { name: '側平板', target: '30秒/邊', duration: 60 },
    ],
  },
];

/** Seed default workout plans for a new user (if they have none) */
export async function seedDefaultWorkouts(userId: number) {
  const [existing] = await pool.execute<RowDataPacket[]>(
    'SELECT id FROM custom_workout_days WHERE user_id = ? LIMIT 1',
    [userId],
  );
  if (existing.length > 0) return;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    for (let i = 0; i < DEFAULT_WORKOUTS.length; i++) {
      const w = DEFAULT_WORKOUTS[i];
      const [result] = await conn.execute<ResultSetHeader>(
        'INSERT INTO custom_workout_days (user_id, title, subtitle, rounds, rest_between_rounds, sort_order, schedule_days) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [userId, w.title, w.subtitle, w.rounds, w.restBetweenRounds, i, JSON.stringify(w.scheduleDays)],
      );

      const dayId = result.insertId;
      if (w.exercises.length > 0) {
        const placeholders = w.exercises.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
        const values = w.exercises.flatMap((ex, j) => [
          dayId, ex.name, ex.target, ex.reps ?? null, ex.duration ?? null, j,
        ]);
        await conn.execute(
          `INSERT INTO custom_exercises (day_id, name, target, reps, duration, sort_order) VALUES ${placeholders}`,
          values,
        );
      }
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
