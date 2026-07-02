const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// JSON fields that need parsing
const JSON_FIELDS = ['frameworks', 'pitfalls', 'evaluation_criteria', 'company_tags', 'key_steps', 'follow_ups'];

function parseJsonFields(question) {
  if (!question) return question;
  const parsed = { ...question };
  for (const field of JSON_FIELDS) {
    if (parsed[field]) {
      try {
        parsed[field] = JSON.parse(parsed[field]);
      } catch {
        // Keep as string if parsing fails
      }
    }
  }
  return parsed;
}

// GET /api/questions - List questions with optional filters
router.get('/', requireAuth, (req, res) => {
  try {
    const { type, category, difficulty, search } = req.query;
    let sql = 'SELECT * FROM questions WHERE is_active = 1';
    const params = [];

    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }
    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (difficulty) {
      sql += ' AND difficulty = ?';
      params.push(difficulty);
    }
    if (search) {
      sql += ' AND (title LIKE ? OR prompt LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY category, difficulty, title';

    const questions = db.prepare(sql).all(...params);
    const parsed = questions.map(parseJsonFields);

    res.json({
      success: true,
      data: { questions: parsed, total: parsed.length }
    });
  } catch (err) {
    console.error('List questions error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve questions'
    });
  }
});

// GET /api/questions/tips - Get tips and methods
router.get('/tips', requireAuth, (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    const tipsPath = path.join(__dirname, '..', '..', 'data', 'tips.json');
    const tipsData = fs.readFileSync(tipsPath, 'utf8');
    res.json({
      success: true,
      data: JSON.parse(tipsData)
    });
  } catch (err) {
    console.error('Get tips error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve tips'
    });
  }
});

// GET /api/questions/bookmarks - Get user's bookmarked question IDs
// NOTE: This must be defined BEFORE /:id to avoid route conflicts
router.get('/bookmarks', requireAuth, (req, res) => {
  try {
    const bookmarks = db.prepare(
      'SELECT question_id FROM bookmarks WHERE user_id = ?'
    ).all(req.user.id);

    res.json({
      success: true,
      data: { bookmarks: bookmarks.map(b => b.question_id) }
    });
  } catch (err) {
    console.error('List bookmarks error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve bookmarks'
    });
  }
});

// GET /api/questions/:id - Get single question
router.get('/:id', requireAuth, (req, res) => {
  try {
    const question = db.prepare(
      'SELECT * FROM questions WHERE id = ? AND is_active = 1'
    ).get(req.params.id);

    if (!question) {
      return res.status(404).json({
        success: false,
        error: 'Question not found'
      });
    }

    res.json({
      success: true,
      data: { question: parseJsonFields(question) }
    });
  } catch (err) {
    console.error('Get question error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve question'
    });
  }
});

// POST /api/questions/:id/bookmark - Toggle bookmark
router.post('/:id/bookmark', requireAuth, (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if bookmark exists
    const existing = db.prepare(
      'SELECT * FROM bookmarks WHERE user_id = ? AND question_id = ?'
    ).get(userId, id);

    if (existing) {
      // Remove bookmark
      db.prepare(
        'DELETE FROM bookmarks WHERE user_id = ? AND question_id = ?'
      ).run(userId, id);
      res.json({
        success: true,
        data: { bookmarked: false, message: 'Bookmark removed' }
      });
    } else {
      // Add bookmark
      db.prepare(
        'INSERT INTO bookmarks (user_id, question_id) VALUES (?, ?)'
      ).run(userId, id);
      res.json({
        success: true,
        data: { bookmarked: true, message: 'Bookmark added' }
      });
    }
  } catch (err) {
    console.error('Toggle bookmark error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to toggle bookmark'
    });
  }
});

module.exports = router;
