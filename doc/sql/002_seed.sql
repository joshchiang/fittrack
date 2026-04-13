-- ============================================================
-- FitTrack — Seed Data (測試資料匯入)
-- 合併自原始: 002_seed_test_user
-- ============================================================

USE fittrack;

-- ----- Test User -------------------------------------------------
-- joshchiang / 030979
-- Password flow: plaintext → SHA-256 → bcrypt(12 rounds)

INSERT INTO users (username, email, password, name)
VALUES (
  'joshchiang',
  'joshchiang@gmail.com',
  '$2b$12$j5lWPkWoxpi1FVGjLY5rl.Y8Tc7P3p3giHERDpqhnrAuY1tDwDeM6',
  'Josh Chiang'
);
