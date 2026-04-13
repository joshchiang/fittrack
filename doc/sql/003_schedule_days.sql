-- Add schedule_days to custom_workout_days
-- Stores a JSON array of weekday numbers (0=Sun, 1=Mon, ..., 6=Sat)

USE fittrack;

ALTER TABLE custom_workout_days
  ADD COLUMN schedule_days JSON DEFAULT NULL COMMENT 'Array of weekday numbers [0-6], e.g. [1,3,0] for Mon/Wed/Sun';
