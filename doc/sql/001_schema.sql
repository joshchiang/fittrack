-- ============================================================
-- FitTrack — Database Schema (結構建立)
-- MySQL 8.0+
-- ============================================================

-- ----- Database --------------------------------------------------

CREATE DATABASE IF NOT EXISTS fittrack
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fittrack;

-- ----- Users -----------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(50)  NOT NULL UNIQUE,
  email       VARCHAR(255) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL COMMENT 'bcrypt hash of SHA-256 digest',
  name        VARCHAR(100) DEFAULT NULL,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email)
) ENGINE=InnoDB;

-- ----- User Profiles ---------------------------------------------

CREATE TABLE IF NOT EXISTS user_profiles (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id           INT UNSIGNED NOT NULL UNIQUE,
  start_date        DATE         DEFAULT NULL,
  reminders_enabled TINYINT(1)   DEFAULT 0,
  reminder_time     VARCHAR(5)   DEFAULT '08:00',
  height            DECIMAL(5,1) DEFAULT NULL COMMENT 'cm',
  gender            ENUM('male','female') DEFAULT NULL,
  birth_date        DATE         DEFAULT NULL,
  created_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ----- Workout Sessions ------------------------------------------

CREATE TABLE IF NOT EXISTS workout_sessions (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id             INT UNSIGNED NOT NULL,
  day_id              TINYINT      DEFAULT NULL COMMENT 'Built-in plan day (1-3), NULL if custom',
  custom_day_id       INT UNSIGNED DEFAULT NULL,
  duration            INT UNSIGNED NOT NULL COMMENT 'Total seconds',
  rounds_completed    TINYINT      NOT NULL,
  completed_exercises JSON         NOT NULL COMMENT 'Array of exercise IDs',
  session_date        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_date (user_id, session_date)
) ENGINE=InnoDB;

-- ----- Custom Workout Days ---------------------------------------

CREATE TABLE IF NOT EXISTS custom_workout_days (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id             INT UNSIGNED NOT NULL,
  title               VARCHAR(100) NOT NULL,
  subtitle            VARCHAR(200) DEFAULT '',
  rounds              TINYINT      NOT NULL DEFAULT 4,
  rest_between_rounds INT UNSIGNED NOT NULL DEFAULT 60 COMMENT 'seconds',
  sort_order          INT          NOT NULL DEFAULT 0,
  schedule_days       JSON         DEFAULT NULL COMMENT 'Array of weekday numbers [0-6], e.g. [1,3,0] for Mon/Wed/Sun',
  created_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_order (user_id, sort_order)
) ENGINE=InnoDB;

-- ----- Custom Exercises ------------------------------------------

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

-- FK: workout_sessions → custom_workout_days
ALTER TABLE workout_sessions
  ADD FOREIGN KEY (custom_day_id) REFERENCES custom_workout_days(id) ON DELETE SET NULL;

-- ----- Public Workout Days (公用菜單) -----------------------------

CREATE TABLE IF NOT EXISTS public_workout_days (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title               VARCHAR(100) NOT NULL,
  subtitle            VARCHAR(200) DEFAULT '',
  rounds              TINYINT      NOT NULL DEFAULT 4,
  rest_between_rounds INT UNSIGNED NOT NULL DEFAULT 60 COMMENT 'seconds',
  sort_order          INT          NOT NULL DEFAULT 0,
  schedule_days       JSON         DEFAULT NULL COMMENT 'Array of weekday numbers [0-6]',
  created_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ----- Public Exercises ------------------------------------------

CREATE TABLE IF NOT EXISTS public_exercises (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  day_id      INT UNSIGNED NOT NULL,
  name        VARCHAR(100) NOT NULL,
  target      VARCHAR(50)  NOT NULL,
  reps        VARCHAR(10)  DEFAULT NULL,
  duration    INT UNSIGNED DEFAULT NULL COMMENT 'seconds, NULL if rep-based',
  description TEXT         DEFAULT NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  FOREIGN KEY (day_id) REFERENCES public_workout_days(id) ON DELETE CASCADE,
  INDEX idx_day_order (day_id, sort_order)
) ENGINE=InnoDB;

-- ----- Body Measurements -----------------------------------------

CREATE TABLE IF NOT EXISTS body_measurements (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  measure_date    DATE         NOT NULL,
  weight          DECIMAL(5,1) DEFAULT NULL COMMENT 'kg',
  body_fat        DECIMAL(4,1) DEFAULT NULL COMMENT 'percentage',
  visceral_fat    DECIMAL(4,1) DEFAULT NULL COMMENT 'level',
  muscle_mass     DECIMAL(4,1) DEFAULT NULL COMMENT 'percentage',
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_user_date (user_id, measure_date),
  INDEX idx_user_date (user_id, measure_date)
) ENGINE=InnoDB;
