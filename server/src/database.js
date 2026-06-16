const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/yuedu.db');

let db;
let SQL;

async function initDb() {
  if (db) return db;

  SQL = await initSqlJs();

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA foreign_keys = ON;');
  initTables();
  return db;
}

function saveDb() {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('[DB] 保存数据库失败', err);
  }
}

function getDb() {
  if (!db) throw new Error('数据库未初始化，请先调用 initDb()');
  return db;
}

function queryAll(sql, params) {
  const d = getDb();
  const stmt = d.prepare(sql);
  if (params) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function runSql(sql, params) {
  const d = getDb();
  if (params) {
    d.run(sql, params);
  } else {
    d.run(sql);
  }
  let lastInsertRowid = null;
  try {
    const result = d.exec('SELECT last_insert_rowid() as id');
    if (result && result.length > 0 && result[0].values && result[0].values.length > 0) {
      lastInsertRowid = result[0].values[0][0];
    }
  } catch (e) {
    console.error('[DB] 获取lastInsertRowid失败', e);
  }
  saveDb();
  return { lastInsertRowid };
}

function initTables() {
  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS user_badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      badge_id INTEGER NOT NULL,
      earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (badge_id) REFERENCES badges(id),
      UNIQUE(user_id, badge_id)
    );
  `);

  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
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
  `);

  db.run(`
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

  saveDb();
  seedDefaultBadges();
}

function seedDefaultBadges() {
  const count = queryOne('SELECT COUNT(*) as cnt FROM badges');
  if (count.cnt > 0) return;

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

  for (const b of badges) {
    db.run(
      'INSERT INTO badges (name, icon, description, category, condition_type, condition_value, points_reward) VALUES (?, ?, ?, ?, ?, ?, ?)',
      b
    );
  }

  db.run(
    'INSERT INTO reading_goals (type, target_count, target_duration, points_reward, badge_id) VALUES (?, ?, ?, ?, ?)',
    ['weekly', 5, 60, 30, 2]
  );
  db.run(
    'INSERT INTO reading_goals (type, target_count, target_duration, points_reward, badge_id) VALUES (?, ?, ?, ?, ?)',
    ['monthly', 20, 240, 100, 3]
  );

  saveDb();
}

module.exports = { initDb, getDb, queryAll, queryOne, runSql, saveDb };
