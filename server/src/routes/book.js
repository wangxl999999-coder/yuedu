const { getDb } = require('../database');

function getBooks(req, res) {
  try {
    const userId = req.user.id;
    const { status } = req.query;
    const db = getDb();

    let sql = 'SELECT * FROM books WHERE user_id = ?';
    const params = [userId];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    sql += ' ORDER BY updated_at DESC';

    const books = db.prepare(sql).all(...params);
    res.json({ code: 0, data: books });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function createBook(req, res) {
  try {
    const { title, totalPages } = req.body;
    if (!title || !totalPages) {
      return res.json({ code: 400, message: '请填写书名和总页数' });
    }

    const db = getDb();
    const result = db.prepare(
      'INSERT INTO books (user_id, title, total_pages, current_page, status) VALUES (?, ?, ?, 0, \'reading\')'
    ).run(req.user.id, title, totalPages);

    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(result.lastInsertRowid);
    res.json({ code: 0, data: book });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function updateBook(req, res) {
  try {
    const { id } = req.params;
    const { currentPage, status } = req.body;
    const db = getDb();

    const book = db.prepare('SELECT * FROM books WHERE id = ? AND user_id = ?').get(id, req.user.id);
    if (!book) {
      return res.json({ code: 404, message: '书籍不存在' });
    }

    const updates = [];
    const values = [];
    if (currentPage !== undefined) { updates.push('current_page = ?'); values.push(currentPage); }
    if (status !== undefined) { updates.push('status = ?'); values.push(status); }
    updates.push("updated_at = datetime('now')");
    values.push(id);

    db.prepare(`UPDATE books SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    const updated = db.prepare('SELECT * FROM books WHERE id = ?').get(id);
    res.json({ code: 0, data: updated });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

function getCurrentBook(req, res) {
  try {
    const db = getDb();
    const book = db.prepare(
      "SELECT * FROM books WHERE user_id = ? AND status = 'reading' ORDER BY updated_at DESC LIMIT 1"
    ).get(req.user.id);

    if (!book) {
      return res.json({ code: 0, data: null });
    }

    const progress = Math.round((book.current_page / book.total_pages) * 100);
    res.json({ code: 0, data: { ...book, progress } });
  } catch (err) {
    res.json({ code: 500, message: err.message });
  }
}

module.exports = { getBooks, createBook, updateBook, getCurrentBook };
