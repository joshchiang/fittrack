-- Seed test user: joshchiang / 030979
-- Password flow: plaintext → SHA-256 → bcrypt(12 rounds)

USE fittrack;

INSERT INTO users (username, email, password, name)
VALUES (
  'joshchiang',
  'joshchiang@gmail.com',
  '$2b$12$j5lWPkWoxpi1FVGjLY5rl.Y8Tc7P3p3giHERDpqhnrAuY1tDwDeM6',
  'Josh Chiang'
);
