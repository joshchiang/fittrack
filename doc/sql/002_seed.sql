-- ============================================================
-- FitTrack — Seed Data (測試資料匯入)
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

-- ----- Public Workouts (公用預設菜單) ----------------------------

-- Day 1: 全身＋代謝
INSERT INTO public_workout_days (title, subtitle, rounds, rest_between_rounds, sort_order, schedule_days)
VALUES ('Day 1: 全身＋代謝', '偏燃脂 + 基礎肌力', 4, 60, 0, '[1]');

SET @day1 = LAST_INSERT_ID();

INSERT INTO public_exercises (day_id, name, target, reps, duration, sort_order) VALUES
(@day1, '深蹲（徒手）',              '15次',     '15',  NULL, 0),
(@day1, '伏地挺身',                  '10-15次',  '12',  NULL, 1),
(@day1, '登山者（Mountain Climber）', '30秒',     NULL,  30,   2),
(@day1, '臀橋',                      '15次',     '15',  NULL, 3),
(@day1, '平板支撐（Plank）',         '30-45秒',  NULL,  45,   4);

-- Day 2: 上半身＋核心
INSERT INTO public_workout_days (title, subtitle, rounds, rest_between_rounds, sort_order, schedule_days)
VALUES ('Day 2: 上半身＋核心', '強化胸、手臂、核心', 4, 60, 1, '[3]');

SET @day2 = LAST_INSERT_ID();

INSERT INTO public_exercises (day_id, name, target, reps, duration, sort_order) VALUES
(@day2, '伏地挺身（可抬腳）',          '8-12次',  '10',  NULL, 0),
(@day2, '窄距伏地挺身',                '6-10次',  '8',   NULL, 1),
(@day2, '反向撐椅（Dips）',            '10-12次', '11',  NULL, 2),
(@day2, '仰臥抬腿',                    '12-15次', '13',  NULL, 3),
(@day2, '俄羅斯轉體（Russian Twist）', '20次',    '20',  NULL, 4);

-- Day 3: 下半身＋爆發
INSERT INTO public_workout_days (title, subtitle, rounds, rest_between_rounds, sort_order, schedule_days)
VALUES ('Day 3: 下半身＋爆發', '提升代謝、降低內臟脂肪', 4, 60, 2, '[0]');

SET @day3 = LAST_INSERT_ID();

INSERT INTO public_exercises (day_id, name, target, reps, duration, sort_order) VALUES
(@day3, '弓箭步',     '12次/腳',  '24',  NULL, 0),
(@day3, '跳深蹲',     '10次',     '10',  NULL, 1),
(@day3, '單腳臀橋',   '10次/腳',  '20',  NULL, 2),
(@day3, '高抬腿跑',   '30秒',     NULL,  30,   3),
(@day3, '側平板',     '30秒/邊',  NULL,  60,   4);
