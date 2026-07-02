const express = require('express');
const { requireAdmin } = require('../middleware/admin');
const { db } = require('../db');

const router = express.Router();

const QUESTION_JSON_FIELDS = ['frameworks', 'pitfalls', 'evaluation_criteria', 'company_tags', 'key_steps', 'follow_ups'];
const FRAMEWORK_JSON_FIELDS = ['steps', 'key_points', 'examples', 'diagram_data', 'pro_tips'];

function parseQuestionJson(q) {
  if (!q) return q;
  const parsed = { ...q };
  for (const field of QUESTION_JSON_FIELDS) {
    if (parsed[field]) {
      try {
        parsed[field] = JSON.parse(parsed[field]);
      } catch {
        // Keep as string
      }
    }
  }
  return parsed;
}

function parseFrameworkJson(fw) {
  if (!fw) return fw;
  const parsed = { ...fw };
  for (const field of FRAMEWORK_JSON_FIELDS) {
    if (parsed[field]) {
      try {
        parsed[field] = JSON.parse(parsed[field]);
      } catch {
        // Keep as string
      }
    }
  }
  return parsed;
}

// Apply admin guard to all routes in this file
router.use(requireAdmin);

// ==========================================
// QUESTIONS CMS
// ==========================================

// GET /api/admin/questions - List all questions
router.get('/questions', (req, res) => {
  try {
    const questions = db.prepare('SELECT * FROM questions ORDER BY created_at DESC').all();
    const parsed = questions.map(parseQuestionJson);
    res.json({ success: true, data: { questions: parsed } });
  } catch (err) {
    console.error('Admin list questions error:', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve questions' });
  }
});

// POST /api/admin/questions - Create new question
router.post('/questions', (req, res) => {
  try {
    const {
      id, category, subcategory, type, difficulty, title, prompt, ideal_answer,
      frameworks, pitfalls, evaluation_criteria, company_tags, key_steps, follow_ups
    } = req.body;

    if (!id || !category || !type || !difficulty || !title || !prompt || !ideal_answer) {
      return res.status(400).json({ success: false, error: 'Required fields are missing' });
    }

    // Check if ID already exists
    const existing = db.prepare('SELECT id FROM questions WHERE id = ?').get(id);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Question ID already exists' });
    }

    db.prepare(`
      INSERT INTO questions (
        id, category, subcategory, type, difficulty, title, prompt, ideal_answer,
        frameworks, pitfalls, evaluation_criteria, company_tags, key_steps, follow_ups
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, category, subcategory || '', type, difficulty, title, prompt, ideal_answer,
      frameworks ? JSON.stringify(frameworks) : null,
      pitfalls ? JSON.stringify(pitfalls) : null,
      evaluation_criteria ? JSON.stringify(evaluation_criteria) : null,
      company_tags ? JSON.stringify(company_tags) : null,
      key_steps ? JSON.stringify(key_steps) : null,
      follow_ups ? JSON.stringify(follow_ups) : null
    );

    res.status(201).json({ success: true, data: { message: 'Question created successfully' } });
  } catch (err) {
    console.error('Admin create question error:', err);
    res.status(500).json({ success: false, error: 'Failed to create question' });
  }
});

// PUT /api/admin/questions/:id - Update question
router.put('/questions/:id', (req, res) => {
  try {
    const { id } = req.params;
    const {
      category, subcategory, type, difficulty, title, prompt, ideal_answer,
      frameworks, pitfalls, evaluation_criteria, company_tags, key_steps, follow_ups, is_active
    } = req.body;

    const existing = db.prepare('SELECT id FROM questions WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }

    db.prepare(`
      UPDATE questions SET
        category = ?, subcategory = ?, type = ?, difficulty = ?, title = ?, prompt = ?, ideal_answer = ?,
        frameworks = ?, pitfalls = ?, evaluation_criteria = ?, company_tags = ?, key_steps = ?, follow_ups = ?,
        is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      category, subcategory || '', type, difficulty, title, prompt, ideal_answer,
      frameworks ? JSON.stringify(frameworks) : null,
      pitfalls ? JSON.stringify(pitfalls) : null,
      evaluation_criteria ? JSON.stringify(evaluation_criteria) : null,
      company_tags ? JSON.stringify(company_tags) : null,
      key_steps ? JSON.stringify(key_steps) : null,
      follow_ups ? JSON.stringify(follow_ups) : null,
      is_active !== undefined ? parseInt(is_active) : 1,
      id
    );

    res.json({ success: true, data: { message: 'Question updated successfully' } });
  } catch (err) {
    console.error('Admin update question error:', err);
    res.status(500).json({ success: false, error: 'Failed to update question' });
  }
});

// DELETE /api/admin/questions/:id - Soft delete question
router.delete('/questions/:id', (req, res) => {
  try {
    const { id } = req.params;
    const result = db.prepare('UPDATE questions SET is_active = 0 WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }

    res.json({ success: true, data: { message: 'Question deactivated successfully' } });
  } catch (err) {
    console.error('Admin delete question error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete question' });
  }
});

// ==========================================
// FRAMEWORKS CMS
// ==========================================

// GET /api/admin/frameworks - List all frameworks
router.get('/frameworks', (req, res) => {
  try {
    const frameworks = db.prepare('SELECT * FROM frameworks ORDER BY sort_order ASC, name ASC').all();
    const parsed = frameworks.map(parseFrameworkJson);
    res.json({ success: true, data: { frameworks: parsed } });
  } catch (err) {
    console.error('Admin list frameworks error:', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve frameworks' });
  }
});

// POST /api/admin/frameworks - Create new framework
router.post('/frameworks', (req, res) => {
  try {
    const {
      id, name, domain, description, when_to_use, steps, key_points, examples,
      diagram_type, diagram_data, pro_tips, sort_order
    } = req.body;

    if (!id || !name || !domain || !description) {
      return res.status(400).json({ success: false, error: 'Required fields are missing' });
    }

    const existing = db.prepare('SELECT id FROM frameworks WHERE id = ?').get(id);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Framework ID already exists' });
    }

    db.prepare(`
      INSERT INTO frameworks (
        id, name, domain, description, when_to_use, steps, key_points, examples,
        diagram_type, diagram_data, pro_tips, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, name, domain, description, when_to_use || '',
      steps ? JSON.stringify(steps) : null,
      key_points ? JSON.stringify(key_points) : null,
      examples ? JSON.stringify(examples) : null,
      diagram_type || null,
      diagram_data ? JSON.stringify(diagram_data) : null,
      pro_tips ? JSON.stringify(pro_tips) : null,
      parseInt(sort_order || 0)
    );

    res.status(201).json({ success: true, data: { message: 'Framework created successfully' } });
  } catch (err) {
    console.error('Admin create framework error:', err);
    res.status(500).json({ success: false, error: 'Failed to create framework' });
  }
});

// PUT /api/admin/frameworks/:id - Update framework
router.put('/frameworks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, domain, description, when_to_use, steps, key_points, examples,
      diagram_type, diagram_data, pro_tips, is_active, sort_order
    } = req.body;

    const existing = db.prepare('SELECT id FROM frameworks WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Framework not found' });
    }

    db.prepare(`
      UPDATE frameworks SET
        name = ?, domain = ?, description = ?, when_to_use = ?, steps = ?, key_points = ?, examples = ?,
        diagram_type = ?, diagram_data = ?, pro_tips = ?, is_active = ?, sort_order = ?
      WHERE id = ?
    `).run(
      name, domain, description, when_to_use || '',
      steps ? JSON.stringify(steps) : null,
      key_points ? JSON.stringify(key_points) : null,
      examples ? JSON.stringify(examples) : null,
      diagram_type || null,
      diagram_data ? JSON.stringify(diagram_data) : null,
      pro_tips ? JSON.stringify(pro_tips) : null,
      is_active !== undefined ? parseInt(is_active) : 1,
      parseInt(sort_order || 0),
      id
    );

    res.json({ success: true, data: { message: 'Framework updated successfully' } });
  } catch (err) {
    console.error('Admin update framework error:', err);
    res.status(500).json({ success: false, error: 'Failed to update framework' });
  }
});

// DELETE /api/admin/frameworks/:id - Soft delete framework
router.delete('/frameworks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const result = db.prepare('UPDATE frameworks SET is_active = 0 WHERE id = ?').run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Framework not found' });
    }

    res.json({ success: true, data: { message: 'Framework deactivated successfully' } });
  } catch (err) {
    console.error('Admin delete framework error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete framework' });
  }
});

// ==========================================
// USER MANAGEMENT
// ==========================================

// GET /api/admin/users - List all users (excluding password_hash)
router.get('/users', (req, res) => {
  try {
    const users = db.prepare('SELECT id, email, name, role, created_at, last_login FROM users ORDER BY created_at DESC').all();
    res.json({ success: true, data: { users } });
  } catch (err) {
    console.error('Admin list users error:', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve users' });
  }
});

// PUT /api/admin/users/:id/role - Change user role
router.put('/users/:id/role', (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (role !== 'user' && role !== 'admin') {
      return res.status(400).json({ success: false, error: 'Invalid role' });
    }

    // Prevent changing own role
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ success: false, error: 'Cannot change your own role' });
    }

    const result = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, data: { message: `User role updated to ${role} successfully` } });
  } catch (err) {
    console.error('Admin update user role error:', err);
    res.status(500).json({ success: false, error: 'Failed to update user role' });
  }
});

// ==========================================
// SYSTEM STATS
// ==========================================

// GET /api/admin/stats - Platform stats
router.get('/stats', (req, res) => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) AS total FROM users').get().total;
    const totalSessions = db.prepare('SELECT COUNT(*) AS total FROM sessions WHERE avg_score IS NOT NULL').get().total;
    const totalQuestions = db.prepare('SELECT COUNT(*) AS total FROM questions').get().total;
    const totalFrameworks = db.prepare('SELECT COUNT(*) AS total FROM frameworks').get().total;

    res.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          totalSessions,
          totalQuestions,
          totalFrameworks
        }
      }
    });
  } catch (err) {
    console.error('Admin get stats error:', err);
    res.status(500).json({ success: false, error: 'Failed to retrieve platform stats' });
  }
});

module.exports = router;
