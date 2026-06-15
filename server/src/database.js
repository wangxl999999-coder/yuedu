const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/yuedu.db');

let db;

function getDb() {
  if (!db) {
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initTables();
  }
  return db;
}

function initTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT UNIQUE NOT NULL,
      unionid TEXT,
      nickname TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      role TEXT DEFAULT 'student' CHECK(role IN ('student', 'parent', 'teacher', 'admin')),
      phone TEXT DEFAULT '',
      points INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      experience INTEGER DEFAULT 0,
      parent_id INTEGER,
      class_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      total_pages INTEGER NOT NULL,
      current_page INTEGER DEFAULT 0,
      status TEXT DEFAULT 'reading' CHECK(status IN ('reading', 'finished', 'abandoned')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      book_id INTEGER,
      start_page INTEGER NOT NULL,
      end_page INTEGER NOT NULL,
      duration INTEGER DEFAULT 0,
      audio_url TEXT,
      note TEXT DEFAULT '',
      checkin_date DATE NOT NULL,
      is_makeup INTEGER DEFAULT 0,
      makeup_points_cost INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (book_id) REFERENCES books(id),
      UNIQUE(user_id, checkin_date)
    );

    CREATE TABLE IF NOT EXISTS badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'achievement' CHECK(category IN ('achievement', 'weekly', 'monthly', 'special')),
      condition_type TEXT NOT NULL,
      condition_value INTEGER NOT NULL,
      points_reward INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      badge_id INTEGER NOT NULL,
      earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (badge_id) REFERENCES badges(id),
      UNIQUE(user_id, badge_id)
    );

    CREATE TABLE IF NOT EXISTS point_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('earn', 'spend')),
      amount INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reference_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      invite_code TEXT UNIQUE NOT NULL,
      teacher_id INTEGER NOT NULL,
      grade TEXT DEFAULT '',
      description TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (teacher_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS class_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      role TEXT DEFAULT 'student' CHECK(role IN ('student', 'teacher')),
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (class_id) REFERENCES classes(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(class_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS homework (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      teacher_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT DEFAULT '',
      type TEXT DEFAULT 'text' CHECK(type IN ('text', 'image')),
      image_url TEXT,
      deadline DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (class_id) REFERENCES classes(id),
      FOREIGN KEY (teacher_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS homework_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      homework_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      content TEXT DEFAULT '',
      image_url TEXT,
      status TEXT DEFAULT 'submitted' CHECK(status IN ('submitted', 'reviewed')),
      teacher_comment TEXT DEFAULT '',
      teacher_id INTEGER,
      reviewed_at DATETIME,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (homework_id) REFERENCES homework(id),
      FOREIGN KEY (student_id) REFERENCES users(id),
      FOREIGN KEY (teacher_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS reading_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('weekly', 'monthly')),
      target_count INTEGER NOT NULL,
      target_duration INTEGER DEFAULT 0,
      points_reward INTEGER DEFAULT 0,
      badge_id INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (badge_id) REFERENCES badges(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      class_id INTEGER,
      title TEXT NOT NULL,
      content TEXT DEFAULT '',
      type TEXT DEFAULT 'system' CHECK(type IN ('system', 'homework', 'badge', 'reminder')),
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  seedDefaultBadges();
}

function seedDefaultBadges() {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM badges').get();
  if (count.cnt > 0) return;

  const insert = db.prepare(
    'INSERT INTO badges (name, icon, description, category, condition_type, condition_value, points_reward) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  const badges = [
    ['阅读新星', 'star', '完成首次打卡', 'achievement', 'total_checkins', 1, 10],
    ['阅读小达人', 'medal', '累计打卡7天', 'achievement', 'total_checkins', 7, 30],
    ['阅读先锋', 'rocket', '累计打卡30天', 'achievement', 'total_checkins', 30, 100],
    ['阅读大师', 'crown', '累计打卡100天', 'achievement', 'total_checkins', 100, 300],
    ['周冠军', 'trophy', '本周打卡排行榜第一', 'weekly', 'weekly_rank', 1, 50],
    ['月度之星', 'diamond', '本月打卡排行榜第一', 'monthly', 'monthly_rank', 1, 100],
    ['坚持不懈', 'fire', '连续打卡7天', 'achievement', 'streak_days', 7, 50],
    ['习惯养成', 'gem', '连续打卡30天', 'achievement', 'streak_days', 30, 200],
    ['书虫', 'book', '完成阅读3本书', 'achievement', 'books_finished', 3, 60],
    ['博览群书', 'library', '完成阅读10本书', 'achievement', 'books_finished', 10, 200],
  ];

  const txn = db.transaction(() => {
    for (const b of badges) {
      insert.run(...b);
    }
  });
  txn();

  const goalInsert = db.prepare(
    'INSERT INTO reading_goals (type, target_count, target_duration, points_reward, badge_id) VALUES (?, ?, ?, ?, ?)'
  );
  const txn2 = db.transaction(() => {
    goalInsert.run('weekly', 5, 60, 30, 2);
    goalInsert.run('monthly', 20, 240, 100, 3);
  });
  txn2();
}

module.exports = { getDb };
