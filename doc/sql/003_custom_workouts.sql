-- Custom workout plans per user

USE fittrack;

-- Custom workout days
CREATE TABLE IF NOT EXISTS custom_workout_days (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id             INT UNSIGNED NOT NULL,
  title               VARCHAR(100) NOT NULL,
  subtitle            VARCHAR(200) DEFAULT '',
  rounds              TINYINT      NOT NULL DEFAULT 4,
  rest_between_rounds INT UNSIGNED NOT NULL DEFAULT 60 COMMENT 'seconds',
  sort_order          INT          NOT NULL DEFAULT 0,
  created_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_order (user_id, sort_order)
) ENGINE=InnoDB;

-- Custom exercises within a workout day
CREATE TABLE IF NOT EXISTS custom_exercises (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  day_id      INT UNSIGNED NOT NULL,
  name        VARCHAR(100) NOT NULL,
  target      VARCHAR(50)  NOT NULL COMMENT 'Display text e.g. 15次 or 30秒',
  reps        VARCHAR(10)  DEFAULT NULL,
  duration    INT UNSIGNED DEFAULT NULL COMMENT 'seconds, NULL if rep-based',
  description TEXT         DEFAULT NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  FOREIGN KEY (day_id) REFERENCES custom_workout_days(id) ON DELETE CASCADE,
  INDEX idx_day_order (day_id, sort_order)
) ENGINE=InnoDB;

-- Update workout_sessions to support custom days (nullable day_id, add custom_day_id)
ALTER TABLE workout_sessions
  MODIFY day_id TINYINT DEFAULT NULL COMMENT 'Built-in plan day (1-3), NULL if custom',
  ADD COLUMN custom_day_id INT UNSIGNED DEFAULT NULL AFTER day_id,
  ADD FOREIGN KEY (custom_day_id) REFERENCES custom_workout_days(id) ON DELETE SET NULL;
