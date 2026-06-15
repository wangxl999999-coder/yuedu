const { getDb } = require('../database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

function getGoals(req, res) {
  try {
    const db = getDb();
    const goals = db.prepare('SELECT rg.*, b.name as badge_name, b.icon as badge_icon FROM reading_goals rg LEFT JOIN badges b ON rg.badge_id = b.id WHERE rg.is_active = 1 ORDER BY rg.type').all();
    res.json({ code: 0, data: goals });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function createGoal(req, res) {
  try {
    const { type, targetCount, targetDuration, pointsReward, badgeId } = req.body;
    if (!type || !targetCount) {
      return res.json({ code: 400, message: '请填写必要信息' });
    }

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO reading_goals (type, target_count, target_duration, points_reward, badge_id) VALUES (?, ?, ?, ?, ?)'
    ).run(type, targetCount, targetDuration || 0, pointsReward || 0, badgeId || null);

    const goal = db.prepare('SELECT rg.*, b.name as badge_name FROM reading_goals rg LEFT JOIN badges b ON rg.badge_id = b.id WHERE rg.id = ?').get(result.lastInsertRowid);
    res.json({ code: 0, data: goal });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function updateGoal(req, res) {
  try {
    const { id } = req.params;
    const { type, targetCount, targetDuration, pointsReward, badgeId, isActive } = req.body;
    const db = getDb();

    const updates = [];
    const values = [];
    if (type !== undefined) { updates.push('type = ?'); values.push(type); }
    if (targetCount !== undefined) { updates.push('target_count = ?'); values.push(targetCount); }
    if (targetDuration !== undefined) { updates.push('target_duration = ?'); values.push(targetDuration); }
    if (pointsReward !== undefined) { updates.push('points_reward = ?'); values.push(pointsReward); }
    if (badgeId !== undefined) { updates.push('badge_id = ?'); values.push(badgeId); }
    if (isActive !== undefined) { updates.push('is_active = ?'); values.push(isActive ? 1 : 0); }

    if (updates.length === 0) return res.json({ code: 400, message: '没有更新内容' });

    values.push(id);
    db.prepare(`UPDATE reading_goals SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const goal = db.prepare('SELECT rg.*, b.name as badge_name FROM reading_goals rg LEFT JOIN badges b ON rg.badge_id = b.id WHERE rg.id = ?').get(id);
    res.json({ code: 0, data: goal });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function deleteGoal(req, res) {
  try {
    const db = getDb();
    db.prepare('UPDATE reading_goals SET is_active = 0 WHERE id = ?').run(req.params.id);
    res.json({ code: 0, message: '删除成功' });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getBadges(req, res) {
  try {
    const db = getDb();
    const badges = db.prepare('SELECT * FROM badges ORDER BY category, condition_value').all();
    res.json({ code: 0, data: badges });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function createBadge(req, res) {
  try {
    const { name, icon, description, category, conditionType, conditionValue, pointsReward } = req.body;
    if (!name || !icon || !conditionType || !conditionValue) {
      return res.json({ code: 400, message: '请填写必要信息' });
    }

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO badges (name, icon, description, category, condition_type, condition_value, points_reward) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(name, icon, description || '', category || 'achievement', conditionType, conditionValue, pointsReward || 0);

    const badge = db.prepare('SELECT * FROM badges WHERE id = ?').get(result.lastInsertRowid);
    res.json({ code: 0, data: badge });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function updateBadge(req, res) {
  try {
    const { id } = req.params;
    const { name, icon, description, category, conditionType, conditionValue, pointsReward } = req.body;
    const db = getDb();

    db.prepare(
      'UPDATE badges SET name=COALESCE(?,name), icon=COALESCE(?,icon), description=COALESCE(?,description), category=COALESCE(?,category), condition_type=COALESCE(?,condition_type), condition_value=COALESCE(?,condition_value), points_reward=COALESCE(?,points_reward) WHERE id = ?'
    ).run(name || null, icon || null, description || null, category || null, conditionType || null, conditionValue || null, pointsReward !== undefined ? pointsReward : null, id);

    const badge = db.prepare('SELECT * FROM badges WHERE id = ?').get(id);
    res.json({ code: 0, data: badge });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getAdminStats(req, res) {
  try {
    const db = getDb();
    const totalUsers = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
    const totalCheckins = db.prepare('SELECT COUNT(*) as cnt FROM checkins').get().cnt;
    const totalBooks = db.prepare('SELECT COUNT(*) as cnt FROM books').get().cnt;
    const totalClasses = db.prepare('SELECT COUNT(*) as cnt FROM classes').get().cnt;
    const todayCheckins = db.prepare("SELECT COUNT(*) as cnt FROM checkins WHERE checkin_date = date('now')").get().cnt;

    const recentCheckins = db.prepare(`
      SELECT c.*, u.nickname, u.avatar_url, b.title as book_title
      FROM checkins c
      JOIN users u ON c.user_id = u.id
      LEFT JOIN books b ON c.book_id = b.id
      ORDER BY c.created_at DESC
      LIMIT 20
    `).all();

    res.json({
      code: 0,
      data: { totalUsers, totalCheckins, totalBooks, totalClasses, todayCheckins, recentCheckins },
    });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getAllUsers(req, res) {
  try {
    const db = getDb();
    const { page = 1, pageSize = 20, role, keyword } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    let sql = 'SELECT id, nickname, avatar_url, role, points, level, experience, phone, created_at FROM users WHERE 1=1';
    const params = [];

    if (role) { sql += ' AND role = ?'; params.push(role); }
    if (keyword) { sql += ' AND (nickname LIKE ? OR phone LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }

    const total = db.prepare(`SELECT COUNT(*) as cnt FROM (${sql})`).get(...params).cnt;
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    const users = db.prepare(sql).all(...params);
    res.json({ code: 0, data: { list: users, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getAllHomework(req, res) {
  try {
    const db = getDb();
    const { page = 1, pageSize = 20, classId, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    let sql = `
      SELECT h.*, c.name as class_name, u.nickname as teacher_name,
        (SELECT COUNT(*) FROM homework_submissions WHERE homework_id = h.id) as submit_count,
        (SELECT COUNT(*) FROM homework_submissions WHERE homework_id = h.id AND status = 'reviewed') as reviewed_count
      FROM homework h
      JOIN classes c ON h.class_id = c.id
      JOIN users u ON h.teacher_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (classId) { sql += ' AND h.class_id = ?'; params.push(classId); }

    sql += ' ORDER BY h.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    const list = db.prepare(sql).all(...params);
    res.json({ code: 0, data: { list, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function adminReviewSubmission(req, res) {
  try {
    const { submissionId } = req.params;
    const { teacherComment, pointsReward } = req.body;
    const db = getDb();

    db.prepare(
      "UPDATE homework_submissions SET teacher_comment = ?, teacher_id = ?, status = 'reviewed', reviewed_at = datetime('now') WHERE id = ?"
    ).run(teacherComment || '', req.user.id, submissionId);

    if (pointsReward && pointsReward > 0) {
      const submission = db.prepare('SELECT * FROM homework_submissions WHERE id = ?').get(submissionId);
      if (submission) {
        db.prepare('UPDATE users SET points = points + ?, experience = experience + ? WHERE id = ?')
          .run(pointsReward, pointsReward, submission.student_id);
        db.prepare('INSERT INTO point_records (user_id, type, amount, reason) VALUES (?, \'earn\', ?, \'作业奖励\')')
          .run(submission.student_id, pointsReward);
      }
    }

    res.json({ code: 0, message: '批改成功' });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getNotifications(req, res) {
  try {
    const db = getDb();
    const user = db.prepare('SELECT class_id FROM users WHERE id = ?').get(req.user.id);

    let notifications = [];
    if (user && user.class_id) {
      notifications = db.prepare(
        'SELECT * FROM notifications WHERE (user_id = ? OR class_id = ?) ORDER BY created_at DESC LIMIT 50'
      ).all(req.user.id, user.class_id);
    } else {
      notifications = db.prepare(
        'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
      ).all(req.user.id);
    }

    res.json({ code: 0, data: notifications });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

module.exports = {
  getGoals, createGoal, updateGoal, deleteGoal,
  getBadges, createBadge, updateBadge,
  getAdminStats, getAllUsers, getAllHomework, adminReviewSubmission,
  getNotifications,
};
