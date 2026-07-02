const { db } = require('../db');

function requireAdmin(req, res, next) {
  try {
    // First check authentication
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

    // Then check admin role
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Admin privileges required.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Admin middleware error:', err);
    return res.status(500).json({
      success: false,
      error: 'Authorization error'
    });
  }
}

module.exports = { requireAdmin };
