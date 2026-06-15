const { getDb } = require('../database');
const { roleMiddleware } = require('../middleware/auth');

function createHomework(req, res) {
  try {
    const { classId, title, content, type, imageUrl, deadline } = req.body;
    if (!classId || !title) {
      return res.json({ code: 400, message: '请填写必要信息' });
    }

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO homework (class_id, teacher_id, title, content, type, image_url, deadline) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(classId, req.user.id, title, content || '', type || 'text', imageUrl || '', deadline || null);

    db.prepare(
      'INSERT INTO notifications (class_id, title, content, type) VALUES (?, ?, ?, \'homework\')'
    ).run(classId, `新作业: ${title}`, content || '');

    const homework = db.prepare('SELECT * FROM homework WHERE id = ?').get(result.lastInsertRowid);
    res.json({ code: 0, data: homework });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getHomeworkList(req, res) {
  try {
    const { classId } = req.params;
    const db = getDb();

    const homework = db.prepare(`
      SELECT h.*, u.nickname as teacher_name,
        (SELECT COUNT(*) FROM homework_submissions WHERE homework_id = h.id) as submit_count
      FROM homework h
      JOIN users u ON h.teacher_id = u.id
      WHERE h.class_id = ?
      ORDER BY h.created_at DESC
    `).all(classId);

    res.json({ code: 0, data: homework });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function submitHomework(req, res) {
  try {
    const { homeworkId } = req.params;
    const { content, imageUrl } = req.body;
    const db = getDb();

    const existing = db.prepare('SELECT 1 FROM homework_submissions WHERE homework_id = ? AND student_id = ?')
      .get(homeworkId, req.user.id);
    if (existing) {
      return res.json({ code: 400, message: '已提交过作业' });
    }

    const result = db.prepare(
      'INSERT INTO homework_submissions (homework_id, student_id, content, image_url) VALUES (?, ?, ?, ?)'
    ).run(homeworkId, req.user.id, content || '', imageUrl || '');

    res.json({ code: 0, data: { submissionId: result.lastInsertRowid } });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getSubmissions(req, res) {
  try {
    const { homeworkId } = req.params;
    const db = getDb();

    const submissions = db.prepare(`
      SELECT hs.*, u.nickname as student_name, u.avatar_url
      FROM homework_submissions hs
      JOIN users u ON hs.student_id = u.id
      WHERE hs.homework_id = ?
      ORDER BY hs.submitted_at DESC
    `).all(homeworkId);

    res.json({ code: 0, data: submissions });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function reviewSubmission(req, res) {
  try {
    const { submissionId } = req.params;
    const { teacherComment } = req.body;
    const db = getDb();

    db.prepare(
      'UPDATE homework_submissions SET teacher_comment = ?, teacher_id = ?, status = \'reviewed\', reviewed_at = datetime(\'now\') WHERE id = ?'
    ).run(teacherComment || '', req.user.id, submissionId);

    const submission = db.prepare('SELECT * FROM homework_submissions WHERE id = ?').get(submissionId);
    res.json({ code: 0, data: submission });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getStudentHomework(req, res) {
  try {
    const db = getDb();
    const user = db.prepare('SELECT class_id FROM users WHERE id = ?').get(req.user.id);
    if (!user || !user.class_id) {
      return res.json({ code: 0, data: [] });
    }

    const homework = db.prepare(`
      SELECT h.*, 
        hs.id as submission_id, hs.content as submission_content, hs.image_url as submission_image,
        hs.status as submission_status, hs.teacher_comment, hs.submitted_at
      FROM homework h
      LEFT JOIN homework_submissions hs ON hs.homework_id = h.id AND hs.student_id = ?
      WHERE h.class_id = ?
      ORDER BY h.created_at DESC
    `).all(req.user.id, user.class_id);

    res.json({ code: 0, data: homework });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

module.exports = { createHomework, getHomeworkList, submitHomework, getSubmissions, reviewSubmission, getStudentHomework };
