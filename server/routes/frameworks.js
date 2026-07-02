const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const JSON_FIELDS = ['steps', 'key_points', 'examples', 'diagram_data', 'pro_tips'];

function parseJsonFields(framework) {
  if (!framework) return framework;
  const parsed = { ...framework };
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

// GET /api/frameworks - List active frameworks
router.get('/', requireAuth, (req, res) => {
  try {
    const frameworks = db.prepare(
      'SELECT * FROM frameworks WHERE is_active = 1 ORDER BY sort_order ASC, name ASC'
    ).all();
    
    const parsed = frameworks.map(parseJsonFields);
    
    res.json({
      success: true,
      data: { frameworks: parsed, total: parsed.length }
    });
  } catch (err) {
    console.error('List frameworks error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve frameworks'
    });
  }
});

// GET /api/frameworks/:id - Get single framework
router.get('/:id', requireAuth, (req, res) => {
  try {
    const framework = db.prepare(
      'SELECT * FROM frameworks WHERE id = ? AND is_active = 1'
    ).get(req.params.id);
    
    if (!framework) {
      return res.status(404).json({
        success: false,
        error: 'Framework not found'
      });
    }
    
    res.json({
      success: true,
      data: { framework: parseJsonFields(framework) }
    });
  } catch (err) {
    console.error('Get framework error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve framework'
    });
  }
});

module.exports = router;
