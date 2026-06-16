const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./database');
const { authMiddleware, roleMiddleware } = require('./middleware/auth');
const { login, updateProfile, getUserInfo } = require('./routes/auth');
const { createCheckin, getCheckinCalendar, getCheckinStats, makeupCheckin } = require('./routes/checkin');
const { getBooks, createBook, updateBook, getCurrentBook } = require('./routes/book');
const { createClass, joinClass, getClassMembers, getLeaderboard, getMyClasses } = require('./routes/class');
const { createHomework, getHomeworkList, submitHomework, getSubmissions, reviewSubmission, getStudentHomework } = require('./routes/homework');
const {
  getGoals, createGoal, updateGoal, deleteGoal,
  getBadges, createBadge, updateBadge,
  getAdminStats, getAllUsers, getAllHomework, adminReviewSubmission,
  getNotifications,
} = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const multer = require('multer');
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const fs = require('fs');
    const dir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`);
  },
});
const upload = multer({ storage });

app.post('/api/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) return res.json({ code: 400, message: '请选择文件' });
  res.json({ code: 0, data: { url: `/uploads/${req.file.filename}` } });
});

app.post('/api/auth/login', login);
app.post('/api/auth/profile', authMiddleware, updateProfile);
app.get('/api/auth/userinfo', authMiddleware, getUserInfo);

app.post('/api/checkin', authMiddleware, createCheckin);
app.get('/api/checkin/calendar', authMiddleware, getCheckinCalendar);
app.get('/api/checkin/stats', authMiddleware, getCheckinStats);
app.post('/api/checkin/makeup', authMiddleware, makeupCheckin);

app.get('/api/books', authMiddleware, getBooks);
app.post('/api/books', authMiddleware, createBook);
app.put('/api/books/:id', authMiddleware, updateBook);
app.get('/api/books/current', authMiddleware, getCurrentBook);

app.post('/api/classes', authMiddleware, createClass);
app.post('/api/classes/join', authMiddleware, joinClass);
app.get('/api/classes', authMiddleware, getMyClasses);
app.get('/api/classes/:classId/members', authMiddleware, getClassMembers);
app.get('/api/classes/:classId/leaderboard/:type', authMiddleware, getLeaderboard);

app.post('/api/homework', authMiddleware, roleMiddleware('teacher'), createHomework);
app.get('/api/homework/:classId', authMiddleware, getHomeworkList);
app.post('/api/homework/:homeworkId/submit', authMiddleware, submitHomework);
app.get('/api/homework/:homeworkId/submissions', authMiddleware, getSubmissions);
app.post('/api/homework/submissions/:submissionId/review', authMiddleware, reviewSubmission);
app.get('/api/homework/student/list', authMiddleware, getStudentHomework);

app.get('/api/admin/stats', authMiddleware, roleMiddleware('admin', 'teacher'), getAdminStats);
app.get('/api/admin/users', authMiddleware, roleMiddleware('admin'), getAllUsers);
app.get('/api/admin/homework', authMiddleware, roleMiddleware('admin', 'teacher'), getAllHomework);
app.post('/api/admin/homework/submissions/:submissionId/review', authMiddleware, roleMiddleware('admin', 'teacher'), adminReviewSubmission);

app.get('/api/goals', authMiddleware, getGoals);
app.post('/api/goals', authMiddleware, roleMiddleware('admin'), createGoal);
app.put('/api/goals/:id', authMiddleware, roleMiddleware('admin'), updateGoal);
app.delete('/api/goals/:id', authMiddleware, roleMiddleware('admin'), deleteGoal);

app.get('/api/badges', authMiddleware, getBadges);
app.post('/api/badges', authMiddleware, roleMiddleware('admin'), createBadge);
app.put('/api/badges/:id', authMiddleware, roleMiddleware('admin'), updateBadge);

app.get('/api/notifications', authMiddleware, getNotifications);

app.get('/api/health', (req, res) => {
  res.json({ code: 0, message: 'ok', timestamp: new Date().toISOString() });
});

async function start() {
  try {
    await initDb();
    console.log('[DB] 数据库初始化完成');
    app.listen(PORT, () => {
      console.log(`阅读打卡后端服务已启动: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[DB] 数据库初始化失败', err);
    process.exit(1);
  }
}

start();

module.exports = app;
