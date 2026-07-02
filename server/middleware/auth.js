const { db } = require('../db');

function requireAuth(req, res, next) {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. Please log in.'
      });
    }

    const user = db.prepare(
      'SELECT id, email, name, role, created_at, last_login FROM users WHERE id = ?'
    ).get(req.session.userId);

    if (!user) {
      req.session.destroy();
      return res.status(401).json({
        success: false,
        error: 'User not found. Please log in again.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({
      success: false,
      error: 'Authentication error'
    });
  }
}

module.exports = { requireAuth };
