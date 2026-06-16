const { queryAll, queryOne, runSql } = require('../database');

function getGoals(req, res) {
  try {
    const goals = queryAll('SELECT rg.*, b.name as badge_name, b.icon as badge_icon FROM reading_goals rg LEFT JOIN badges b ON rg.badge_id = b.id WHERE rg.is_active = 1 ORDER BY rg.type');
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

    const result = runSql(
      'INSERT INTO reading_goals (type, target_count, target_duration, points_reward, badge_id) VALUES (?, ?, ?, ?, ?)',
      [type, targetCount, targetDuration || 0, pointsReward || 0, badgeId || null]
    );

    const goal = queryOne('SELECT rg.*, b.name as badge_name FROM reading_goals rg LEFT JOIN badges b ON rg.badge_id = b.id WHERE rg.id = ?', [result.lastInsertRowid]);
    res.json({ code: 0, data: goal });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function updateGoal(req, res) {
  try {
    const { id } = req.params;
    const { type, targetCount, targetDuration, pointsReward, badgeId, isActive } = req.body;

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
    runSql(`UPDATE reading_goals SET ${updates.join(', ')} WHERE id = ?`, values);

    const goal = queryOne('SELECT rg.*, b.name as badge_name FROM reading_goals rg LEFT JOIN badges b ON rg.badge_id = b.id WHERE rg.id = ?', [id]);
    res.json({ code: 0, data: goal });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function deleteGoal(req, res) {
  try {
    runSql('UPDATE reading_goals SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ code: 0, message: '删除成功' });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getBadges(req, res) {
  try {
    const badges = queryAll('SELECT * FROM badges ORDER BY category, condition_value');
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

    const result = runSql(
      'INSERT INTO badges (name, icon, description, category, condition_type, condition_value, points_reward) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, icon, description || '', category || 'achievement', conditionType, conditionValue, pointsReward || 0]
    );

    const badge = queryOne('SELECT * FROM badges WHERE id = ?', [result.lastInsertRowid]);
    res.json({ code: 0, data: badge });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function updateBadge(req, res) {
  try {
    const { id } = req.params;
    const { name, icon, description, category, conditionType, conditionValue, pointsReward } = req.body;

    const updates = [];
    const values = [];
    if (name) { updates.push('name = ?'); values.push(name); }
    if (icon) { updates.push('icon = ?'); values.push(icon); }
    if (description !== undefined) { updates.push('description = ?'); values.push(description); }
    if (category) { updates.push('category = ?'); values.push(category); }
    if (conditionType) { updates.push('condition_type = ?'); values.push(conditionType); }
    if (conditionValue !== undefined) { updates.push('condition_value = ?'); values.push(conditionValue); }
    if (pointsReward !== undefined) { updates.push('points_reward = ?'); values.push(pointsReward); }

    if (updates.length === 0) return res.json({ code: 400, message: '没有更新内容' });

    values.push(id);
    runSql(`UPDATE badges SET ${updates.join(', ')} WHERE id = ?`, values);

    const badge = queryOne('SELECT * FROM badges WHERE id = ?', [id]);
    res.json({ code: 0, data: badge });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getAdminStats(req, res) {
  try {
    const totalUsers = queryOne('SELECT COUNT(*) as cnt FROM users').cnt;
    const totalCheckins = queryOne('SELECT COUNT(*) as cnt FROM checkins').cnt;
    const totalBooks = queryOne('SELECT COUNT(*) as cnt FROM books').cnt;
    const totalClasses = queryOne('SELECT COUNT(*) as cnt FROM classes').cnt;
    const todayCheckins = queryOne("SELECT COUNT(*) as cnt FROM checkins WHERE checkin_date = date('now')").cnt;

    const recentCheckins = queryAll(`
      SELECT c.*, u.nickname, u.avatar_url, b.title as book_title
      FROM checkins c
      JOIN users u ON c.user_id = u.id
      LEFT JOIN books b ON c.book_id = b.id
      ORDER BY c.created_at DESC
      LIMIT 20
    `);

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
    const { page = 1, pageSize = 20, role, keyword } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);

    let sql = 'SELECT id, nickname, avatar_url, role, points, level, experience, phone, created_at FROM users WHERE 1=1';
    const params = [];

    if (role) { sql += ' AND role = ?'; params.push(role); }
    if (keyword) { sql += ' AND (nickname LIKE ? OR phone LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }

    const total = queryOne(`SELECT COUNT(*) as cnt FROM (${sql})`, params).cnt;
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(pageSize), offset);

    const users = queryAll(sql, params);
    res.json({ code: 0, data: { list: users, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getAllHomework(req, res) {
  try {
    const { page = 1, pageSize = 20, classId } = req.query;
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

    const list = queryAll(sql, params);
    res.json({ code: 0, data: { list, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function adminReviewSubmission(req, res) {
  try {
    const { submissionId } = req.params;
    const { teacherComment, pointsReward } = req.body;

    runSql(
      "UPDATE homework_submissions SET teacher_comment = ?, teacher_id = ?, status = 'reviewed', reviewed_at = datetime('now') WHERE id = ?",
      [teacherComment || '', req.user.id, submissionId]
    );

    if (pointsReward && pointsReward > 0) {
      const submission = queryOne('SELECT * FROM homework_submissions WHERE id = ?', [submissionId]);
      if (submission) {
        runSql('UPDATE users SET points = points + ?, experience = experience + ? WHERE id = ?',
          [pointsReward, pointsReward, submission.student_id]);
        runSql("INSERT INTO point_records (user_id, type, amount, reason) VALUES (?, 'earn', ?, '作业奖励')",
          [submission.student_id, pointsReward]);
      }
    }

    res.json({ code: 0, message: '批改成功' });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getNotifications(req, res) {
  try {
    const user = queryOne('SELECT class_id FROM users WHERE id = ?', [req.user.id]);

    let notifications = [];
    if (user && user.class_id) {
      notifications = queryAll(
        'SELECT * FROM notifications WHERE (user_id = ? OR class_id = ?) ORDER BY created_at DESC LIMIT 50',
        [req.user.id, user.class_id]
      );
    } else {
      notifications = queryAll(
        'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
        [req.user.id]
      );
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
