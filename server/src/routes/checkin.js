const { getDb } = require('../database');
const { getLevelConfig } = require('./auth');

function createCheckin(req, res) {
  try {
    const { bookId, startPage, endPage, duration, audioUrl, note } = req.body;
    const userId = req.user.id;

    if (!startPage || !endPage) {
      return res.json({ code: 400, message: '请填写阅读页数' });
    }

    const db = getDb();
    const today = new Date().toISOString().split('T')[0];

    const existing = db.prepare('SELECT 1 FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, today);
    if (existing) {
      return res.json({ code: 400, message: '今日已打卡' });
    }

    let targetBookId = bookId;
    if (targetBookId) {
      const book = db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?').get(targetBookId, userId);
      if (!book) {
        return res.json({ code: 400, message: '书籍不存在' });
      }
      db.prepare('UPDATE books SET current_page = ?, status = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run(endPage, endPage >= book.total_pages ? 'finished' : 'reading', targetBookId);
    }

    const insert = db.prepare(
      'INSERT INTO checkins (user_id, book_id, start_page, end_page, duration, audio_url, note, checkin_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const result = insert.run(userId, targetBookId, startPage, endPage, duration || 0, audioUrl || '', note || '', today);

    addPoints(db, userId, 5, '每日打卡奖励', result.lastInsertRowid);

    let streakDays = 0;
    for (let i = 0; i < 365; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const exists = db.prepare('SELECT 1 FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, dateStr);
      if (exists) {
        streakDays++;
      } else if (dateStr !== today) {
        break;
      }
    }

    const totalCheckins = db.prepare('SELECT COUNT(*) as cnt FROM checkins WHERE user_id = ?').get(userId).cnt;
    checkAndAwardBadges(db, userId, streakDays, totalCheckins);

    res.json({
      code: 0,
      data: {
        checkinId: result.lastInsertRowid,
        streakDays,
        totalCheckins,
        pointsEarned: 5,
      },
    });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getCheckinCalendar(req, res) {
  try {
    const { year, month } = req.query;
    const userId = req.user.id;
    const y = parseInt(year) || new Date().getFullYear();
    const m = parseInt(month) || new Date().getMonth() + 1;

    const db = getDb();
    const startDate = `${y}-${String(m).padStart(2, '0')}-01`;
    const endDate = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;

    const checkins = db.prepare(
      'SELECT * FROM checkins WHERE user_id = ? AND checkin_date >= ? AND checkin_date < ? ORDER BY checkin_date'
    ).all(userId, startDate, endDate);

    const calendar = {};
    for (const c of checkins) {
      const day = parseInt(c.checkin_date.split('-')[2]);
      calendar[day] = {
        checkinId: c.id,
        startPage: c.start_page,
        endPage: c.end_page,
        duration: c.duration,
        hasAudio: !!c.audio_url,
        isMakeup: !!c.is_makeup,
        bookId: c.book_id,
      };
    }

    let streakDays = 0;
    const today = new Date().toISOString().split('T')[0];
    for (let i = 0; i < 365; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const exists = db.prepare('SELECT 1 FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, dateStr);
      if (exists) {
        streakDays++;
      } else if (dateStr !== today) {
        break;
      }
    }

    const totalCheckins = db.prepare('SELECT COUNT(*) as cnt FROM checkins WHERE user_id = ?').get(userId).cnt;

    res.json({
      code: 0,
      data: { year: y, month: m, calendar, streakDays, totalCheckins },
    });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getCheckinStats(req, res) {
  try {
    const userId = req.user.id;
    const db = getDb();

    let streakDays = 0;
    const today = new Date().toISOString().split('T')[0];
    for (let i = 0; i < 365; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const exists = db.prepare('SELECT 1 FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, dateStr);
      if (exists) {
        streakDays++;
      } else if (dateStr !== today) {
        break;
      }
    }

    const totalCheckins = db.prepare('SELECT COUNT(*) as cnt FROM checkins WHERE user_id = ?').get(userId).cnt;
    const booksFinished = db.prepare("SELECT COUNT(*) as cnt FROM books WHERE user_id = ? AND status = 'finished'").get(userId).cnt;
    const currentBook = db.prepare("SELECT * FROM books WHERE user_id = ? AND status = 'reading' ORDER BY updated_at DESC LIMIT 1").get(userId);

    const todayChecked = db.prepare('SELECT 1 FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, today);

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekStartStr = weekStart.toISOString().split('T')[0];
    const weekCheckins = db.prepare('SELECT COUNT(*) as cnt FROM checkins WHERE user_id = ? AND checkin_date >= ?').get(userId, weekStartStr).cnt;

    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const monthCheckins = db.prepare('SELECT COUNT(*) as cnt FROM checkins WHERE user_id = ? AND checkin_date >= ?').get(userId, monthStart).cnt;

    const goals = db.prepare("SELECT * FROM reading_goals WHERE is_active = 1 ORDER BY type").all();

    let readingProgress = 0;
    let bookTitle = '';
    let totalPages = 0;
    let currentPage = 0;
    if (currentBook) {
      bookTitle = currentBook.title;
      totalPages = currentBook.total_pages;
      currentPage = currentBook.current_page;
      readingProgress = Math.round((currentPage / totalPages) * 100);
    }

    res.json({
      code: 0,
      data: {
        streakDays,
        totalCheckins,
        booksFinished,
        todayChecked: !!todayChecked,
        weekCheckins,
        monthCheckins,
        currentBook: currentBook ? { id: currentBook.id, title: bookTitle, totalPages, currentPage, progress: readingProgress } : null,
        goals,
      },
    });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function makeupCheckin(req, res) {
  try {
    const { checkinDate, bookId, startPage, endPage, duration, audioUrl, note } = req.body;
    const userId = req.user.id;

    if (!checkinDate) {
      return res.json({ code: 400, message: '请选择补打卡日期' });
    }

    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const cost = 20;

    if (user.points < cost) {
      return res.json({ code: 400, message: '积分不足，无法补打卡' });
    }

    const existing = db.prepare('SELECT 1 FROM checkins WHERE user_id = ? AND checkin_date = ?').get(userId, checkinDate);
    if (existing) {
      return res.json({ code: 400, message: '该日期已打卡' });
    }

    const today = new Date().toISOString().split('T')[0];
    if (checkinDate >= today) {
      return res.json({ code: 400, message: '只能补打卡过去的日期' });
    }

    const txn = db.transaction(() => {
      db.prepare('UPDATE users SET points = points - ?, updated_at = datetime(\'now\') WHERE id = ?').run(cost, userId);

      db.prepare(
        'INSERT INTO checkins (user_id, book_id, start_page, end_page, duration, audio_url, note, checkin_date, is_makeup, makeup_points_cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)'
      ).run(userId, bookId || null, startPage || 0, endPage || 0, duration || 0, audioUrl || '', note || '', checkinDate, cost);

      db.prepare(
        'INSERT INTO point_records (user_id, type, amount, reason, reference_id) VALUES (?, \'spend\', ?, \'补打卡消耗积分\', ?)'
      ).run(userId, cost, checkinDate);
    });
    txn();

    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);

    res.json({
      code: 0,
      data: { remainingPoints: updatedUser.points, cost },
    });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function addPoints(db, userId, amount, reason, referenceId) {
  db.prepare('UPDATE users SET points = points + ?, experience = experience + ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(amount, amount, userId);
  db.prepare('INSERT INTO point_records (user_id, type, amount, reason, reference_id) VALUES (?, \'earn\', ?, ?, ?)')
    .run(userId, amount, reason, referenceId || null);
}

function checkAndAwardBadges(db, userId, streakDays, totalCheckins) {
  const badges = db.prepare('SELECT * FROM badges').all();
  const userBadges = db.prepare('SELECT badge_id FROM user_badges WHERE user_id = ?').all(userId);
  const earnedIds = new Set(userBadges.map(b => b.badge_id));

  const booksFinished = db.prepare("SELECT COUNT(*) as cnt FROM books WHERE user_id = ? AND status = 'finished'").get(userId).cnt;

  const txn = db.transaction(() => {
    for (const badge of badges) {
      if (earnedIds.has(badge.id)) continue;

      let earned = false;
      switch (badge.condition_type) {
        case 'total_checkins': earned = totalCheckins >= badge.condition_value; break;
        case 'streak_days': earned = streakDays >= badge.condition_value; break;
        case 'books_finished': earned = booksFinished >= badge.condition_value; break;
      }

      if (earned) {
        db.prepare('INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?)').run(userId, badge.id);
        if (badge.points_reward > 0) {
          addPoints(db, userId, badge.points_reward, `获得勋章: ${badge.name}`, badge.id);
        }
      }
    }
  });
  txn();
}

module.exports = { createCheckin, getCheckinCalendar, getCheckinStats, makeupCheckin };
