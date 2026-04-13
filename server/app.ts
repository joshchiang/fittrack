import express from 'express';
import dotenv from 'dotenv';
import authRouter from './auth';
import sessionsRouter from './sessions';
import workoutsRouter from './workouts';
import publicWorkoutsRouter from './public-workouts';
import measurementsRouter from './measurements';

dotenv.config();

export function createApp() {
  const app = express();

  app.use(express.json());

  // API Routes
  app.use('/api/auth', authRouter);
  app.use('/api/sessions', sessionsRouter);
  app.use('/api/workouts', workoutsRouter);
  app.use('/api/public-workouts', publicWorkoutsRouter);
  app.use('/api/measurements', measurementsRouter);

  return app;
}
