-- FitTrack Database Schema
-- MySQL 8.0+

CREATE DATABASE IF NOT EXISTS fittrack
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fittrack;

-- Users table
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

-- User profiles
CREATE TABLE IF NOT EXISTS user_profiles (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id           INT UNSIGNED NOT NULL UNIQUE,
  start_date        DATE         DEFAULT NULL,
  reminders_enabled TINYINT(1)   DEFAULT 0,
  reminder_time     VARCHAR(5)   DEFAULT '08:00',
  created_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Workout sessions
CREATE TABLE IF NOT EXISTS workout_sessions (
  id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id             INT UNSIGNED NOT NULL,
  day_id              TINYINT      NOT NULL COMMENT 'Workout plan day (1-3)',
  duration            INT UNSIGNED NOT NULL COMMENT 'Total seconds',
  rounds_completed    TINYINT      NOT NULL,
  completed_exercises JSON         NOT NULL COMMENT 'Array of exercise IDs',
  session_date        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_date (user_id, session_date)
) ENGINE=InnoDB;
