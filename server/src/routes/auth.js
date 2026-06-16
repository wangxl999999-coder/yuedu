const { getDb, queryAll, queryOne, runSql } = require('../database');
const { generateToken } = require('../middleware/auth');

const WX_APPID = process.env.WX_APPID || 'wx_mock_appid';
const WX_SECRET = process.env.WX_SECRET || 'wx_mock_secret';

async function wxCode2Session(code) {
  if (process.env.NODE_ENV !== 'production') {
    return { openid: `mock_openid_${code}`, session_key: 'mock_session_key' };
  }
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${WX_APPID}&secret=${WX_SECRET}&js_code=${code}&grant_type=authorization_code`;
  const resp = await fetch(url);
  return resp.json();
}

function login(req, res) {
  try {
    const { code } = req.body;
    if (!code) {
      return res.json({ code: 400, message: '缺少code参数' });
    }

    wxCode2Session(code).then((wxResult) => {
      if (!wxResult.openid) {
        return res.json({ code: 400, message: '微信登录失败' });
      }

      let user = queryOne('SELECT * FROM users WHERE openid = ?', [wxResult.openid]);

      if (!user) {
        runSql(
          'INSERT INTO users (openid, nickname, avatar_url, role) VALUES (?, ?, ?, ?)',
          [wxResult.openid, '新用户', '', 'student']
        );
        user = queryOne('SELECT * FROM users WHERE openid = ?', [wxResult.openid]);
      }

      if (!user) {
        return res.json({ code: 500, message: '用户创建失败' });
      }

      const token = generateToken({
        id: user.id,
        openid: user.openid,
        role: user.role,
      });

      res.json({
        code: 0,
        data: {
          token,
          userInfo: {
            id: user.id,
            nickname: user.nickname,
            avatarUrl: user.avatar_url,
            role: user.role,
            points: user.points,
            level: user.level,
            experience: user.experience,
          },
        },
      });
    });
  } catch (err) {
    console.error('[Auth] 登录失败', err);
    res.json({ code: 500, message: err.message });
  }
}

function updateProfile(req, res) {
  try {
    const { nickname, avatarUrl, role, phone } = req.body;
    const updates = [];
    const values = [];

    if (nickname !== undefined) { updates.push('nickname = ?'); values.push(nickname); }
    if (avatarUrl !== undefined) { updates.push('avatar_url = ?'); values.push(avatarUrl); }
    if (role !== undefined) { updates.push('role = ?'); values.push(role); }
    if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }

    if (updates.length === 0) {
      return res.json({ code: 400, message: '没有需要更新的字段' });
    }

    updates.push("updated_at = datetime('now')");
    values.push(req.user.id);

    runSql(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    const user = queryOne('SELECT * FROM users WHERE id = ?', [req.user.id]);

    const token = generateToken({ id: user.id, openid: user.openid, role: user.role });

    res.json({
      code: 0,
      data: {
        token,
        userInfo: {
          id: user.id,
          nickname: user.nickname,
          avatarUrl: user.avatar_url,
          role: user.role,
          points: user.points,
          level: user.level,
          experience: user.experience,
        },
      },
    });
  } catch (err) {
    console.error('[Auth] 更新资料失败', err);
    res.json({ code: 500, message: err.message });
  }
}

function getUserInfo(req, res) {
  try {
    const user = queryOne('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.json({ code: 404, message: '用户不存在' });
    }

    const totalCheckins = queryOne('SELECT COUNT(*) as cnt FROM checkins WHERE user_id = ?', [user.id]).cnt;
    const booksFinished = queryOne("SELECT COUNT(*) as cnt FROM books WHERE user_id = ? AND status = 'finished'", [user.id]).cnt;
    const badges = queryAll(`
      SELECT b.*, ub.earned_at FROM user_badges ub
      JOIN badges b ON ub.badge_id = b.id
      WHERE ub.user_id = ?
      ORDER BY ub.earned_at DESC
    `, [user.id]);

    let streakDays = 0;
    const today = new Date().toISOString().split('T')[0];
    for (let i = 0; i < 365; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const exists = queryOne('SELECT 1 as ok FROM checkins WHERE user_id = ? AND checkin_date = ?', [user.id, dateStr]);
      if (exists) {
        streakDays++;
      } else if (dateStr !== today) {
        break;
      }
    }

    const levelConfig = getLevelConfig(user.experience);

    res.json({
      code: 0,
      data: {
        id: user.id,
        nickname: user.nickname,
        avatarUrl: user.avatar_url,
        role: user.role,
        points: user.points,
        level: levelConfig.level,
        levelName: levelConfig.name,
        experience: user.experience,
        nextLevelExp: levelConfig.nextExp,
        totalCheckins,
        streakDays,
        booksFinished,
        badges,
      },
    });
  } catch (err) {
    console.error('[Auth] 获取用户信息失败', err);
    res.json({ code: 500, message: err.message });
  }
}

function getLevelConfig(exp) {
  const levels = [
    { level: 1, name: '阅读萌新', minExp: 0, nextExp: 100 },
    { level: 2, name: '阅读学徒', minExp: 100, nextExp: 300 },
    { level: 3, name: '阅读行者', minExp: 300, nextExp: 600 },
    { level: 4, name: '阅读达人', minExp: 600, nextExp: 1000 },
    { level: 5, name: '阅读专家', minExp: 1000, nextExp: 1500 },
    { level: 6, name: '阅读大师', minExp: 1500, nextExp: 2200 },
    { level: 7, name: '阅读宗师', minExp: 2200, nextExp: 3000 },
    { level: 8, name: '阅读传奇', minExp: 3000, nextExp: 4000 },
    { level: 9, name: '阅读圣者', minExp: 4000, nextExp: 5500 },
    { level: 10, name: '阅读之神', minExp: 5500, nextExp: 999999 },
  ];

  let current = levels[0];
  for (const l of levels) {
    if (exp >= l.minExp) current = l;
    else break;
  }
  return current;
}

module.exports = { login, updateProfile, getUserInfo, getLevelConfig };
