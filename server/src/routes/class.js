const { getDb } = require('../database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

function createClass(req, res) {
  try {
    const { name, grade, description } = req.body;
    if (!name) return res.json({ code: 400, message: '请填写班级名称' });

    const db = getDb();
    const inviteCode = generateInviteCode();
    const result = db.prepare(
      'INSERT INTO classes (name, invite_code, teacher_id, grade, description) VALUES (?, ?, ?, ?, ?)'
    ).run(name, inviteCode, req.user.id, grade || '', description || '');

    db.prepare('INSERT INTO class_members (class_id, user_id, role) VALUES (?, ?, \'teacher\')')
      .run(result.lastInsertRowid, req.user.id);

    const cls = db.prepare('SELECT * FROM classes WHERE id = ?').get(result.lastInsertRowid);
    res.json({ code: 0, data: cls });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function joinClass(req, res) {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) return res.json({ code: 400, message: '请填写邀请码' });

    const db = getDb();
    const cls = db.prepare('SELECT * FROM classes WHERE invite_code = ?').get(inviteCode);
    if (!cls) return res.json({ code: 404, message: '班级不存在' });

    const existing = db.prepare('SELECT 1 FROM class_members WHERE class_id = ? AND user_id = ?').get(cls.id, req.user.id);
    if (existing) return res.json({ code: 400, message: '已加入该班级' });

    db.prepare('INSERT INTO class_members (class_id, user_id, role) VALUES (?, ?, \'student\')')
      .run(cls.id, req.user.id);
    db.prepare('UPDATE users SET class_id = ? WHERE id = ?').run(cls.id, req.user.id);

    res.json({ code: 0, data: { classId: cls.id, name: cls.name } });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getClassMembers(req, res) {
  try {
    const { classId } = req.params;
    const db = getDb();

    const members = db.prepare(`
      SELECT u.id, u.nickname, u.avatar_url, u.role, cm.role as class_role, cm.joined_at
      FROM class_members cm
      JOIN users u ON cm.user_id = u.id
      WHERE cm.class_id = ?
      ORDER BY cm.role, cm.joined_at
    `).all(classId);

    res.json({ code: 0, data: members });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getLeaderboard(req, res) {
  try {
    const { classId, type } = req.params;
    const db = getDb();

    let dateCondition = '';
    if (type === 'weekly') {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      dateCondition = `AND c.checkin_date >= '${weekStart.toISOString().split('T')[0]}'`;
    } else if (type === 'monthly') {
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
      dateCondition = `AND c.checkin_date >= '${monthStart}'`;
    }

    const leaderboard = db.prepare(`
      SELECT u.id, u.nickname, u.avatar_url, COUNT(c.id) as checkin_count,
             SUM(c.end_page - c.start_page) as total_pages,
             SUM(c.duration) as total_duration
      FROM class_members cm
      JOIN users u ON cm.user_id = u.id
      LEFT JOIN checkins c ON c.user_id = u.id ${dateCondition}
      WHERE cm.class_id = ? AND cm.role = 'student'
      GROUP BY u.id
      ORDER BY checkin_count DESC, total_pages DESC
      LIMIT 50
    `).all(classId);

    res.json({ code: 0, data: leaderboard });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getMyClasses(req, res) {
  try {
    const db = getDb();
    const classes = db.prepare(`
      SELECT c.*, cm.role as my_role,
        (SELECT COUNT(*) FROM class_members WHERE class_id = c.id) as member_count
      FROM class_members cm
      JOIN classes c ON cm.class_id = c.id
      WHERE cm.user_id = ?
      ORDER BY c.created_at DESC
    `).all(req.user.id);

    res.json({ code: 0, data: classes });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

module.exports = { createClass, joinClass, getClassMembers, getLeaderboard, getMyClasses };
