const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function integerInRange(value, min, max) {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : null;
}

// POST /api/sessions - Start a new session
router.post('/', requireAuth, (req, res) => {
  try {
    const { type, difficulty, total_questions } = req.body;
    
    const totalQuestions = integerInRange(total_questions, 1, 100);
    if (!type || !totalQuestions) {
      return res.status(400).json({
        success: false,
        error: 'Session type and total questions count are required'
      });
    }

    const result = db.prepare(`
      INSERT INTO sessions (user_id, type, difficulty, total_questions, avg_score)
      VALUES (?, ?, ?, ?, NULL)
    `).run(req.user.id, type, difficulty || 'medium', totalQuestions);

    res.status(201).json({
      success: true,
      data: { sessionId: result.lastInsertRowid }
    });
  } catch (err) {
    console.error('Create session error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to create session'
    });
  }
});

// POST /api/sessions/:id/responses - Submit a question response
router.post('/:id/responses', requireAuth, (req, res) => {
  try {
    const sessionId = parseInt(req.params.id);
    const {
      question_id,
      user_answer,
      structure_score,
      analysis_score,
      communication_score,
      creativity_score,
      time_spent,
      ai_feedback
    } = req.body;

    if (!question_id) {
      return res.status(400).json({
        success: false,
        error: 'Question ID is required'
      });
    }

    // Verify session belongs to the user
    const session = db.prepare('SELECT id FROM sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, req.user.id);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found or access denied'
      });
    }

    const scores = [structure_score, analysis_score, communication_score, creativity_score]
      .map(score => integerInRange(score ?? 0, 0, 5));
    const timeSpent = integerInRange(time_spent ?? 0, 0, 86400);
    if (scores.includes(null) || timeSpent === null) {
      return res.status(400).json({
        success: false,
        error: 'Scores must be integers from 0 to 5 and time spent must be between 0 and 86400 seconds'
      });
    }

    // Insert response
    const result = db.prepare(`
      INSERT INTO responses (
        session_id, question_id, user_answer, 
        structure_score, analysis_score, communication_score, creativity_score, 
        ai_feedback, time_spent
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      sessionId,
      question_id,
      user_answer || '',
      ...scores,
      ai_feedback ? JSON.stringify(ai_feedback) : null,
      timeSpent
    );

    res.status(201).json({
      success: true,
      data: { responseId: result.lastInsertRowid }
    });
  } catch (err) {
    console.error('Add response error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to save response'
    });
  }
});

// POST /api/sessions/:id/complete - Complete the session and compute average score
router.post('/:id/complete', requireAuth, (req, res) => {
  try {
    const sessionId = parseInt(req.params.id);

    // Verify session belongs to the user
    const session = db.prepare('SELECT id FROM sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, req.user.id);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found or access denied'
      });
    }

    // Get all responses for the session
    const responses = db.prepare(`
      SELECT structure_score, analysis_score, communication_score, creativity_score 
      FROM responses 
      WHERE session_id = ?
    `).all(sessionId);

    let avgScore = 0;
    if (responses.length > 0) {
      let totalScores = 0;
      responses.forEach(r => {
        // Calculate the score of the response as the average of the 4 dimensions
        // Each dimension is rated 1-5, so the response score is also 1-5.
        const responseAvg = (r.structure_score + r.analysis_score + r.communication_score + r.creativity_score) / 4;
        totalScores += responseAvg;
      });
      avgScore = totalScores / responses.length;
    }

    // Update session
    db.prepare(`
      UPDATE sessions 
      SET avg_score = ?, completed_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(avgScore, sessionId);

    res.json({
      success: true,
      data: { avgScore, completed: true }
    });
  } catch (err) {
    console.error('Complete session error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to complete session'
    });
  }
});

// GET /api/sessions - List user's past completed sessions
router.get('/', requireAuth, (req, res) => {
  try {
    const sessions = db.prepare(`
      SELECT * FROM sessions 
      WHERE user_id = ? AND avg_score IS NOT NULL 
      ORDER BY completed_at DESC 
      LIMIT 50
    `).all(req.user.id);

    res.json({
      success: true,
      data: { sessions }
    });
  } catch (err) {
    console.error('Get history error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve session history'
    });
  }
});

// GET /api/sessions/stats - Get user performance stats
router.get('/stats', requireAuth, (req, res) => {
  try {
    const userId = req.user.id;

    // Total sessions
    const totalSessionsRow = db.prepare(`
      SELECT COUNT(*) AS total FROM sessions 
      WHERE user_id = ? AND avg_score IS NOT NULL
    `).get(userId);
    const totalSessions = totalSessionsRow ? totalSessionsRow.total : 0;

    // Total questions answered
    const totalQuestionsRow = db.prepare(`
      SELECT COUNT(*) AS total FROM responses r 
      JOIN sessions s ON r.session_id = s.id 
      WHERE s.user_id = ? AND s.avg_score IS NOT NULL
    `).get(userId);
    const totalQuestions = totalQuestionsRow ? totalQuestionsRow.total : 0;

    // Average overall score
    const avgOverallRow = db.prepare(`
      SELECT AVG(avg_score) AS avg FROM sessions 
      WHERE user_id = ? AND avg_score IS NOT NULL
    `).get(userId);
    const avgOverall = avgOverallRow && avgOverallRow.avg !== null ? parseFloat(avgOverallRow.avg.toFixed(2)) : 0;

    // Average scores by dimension
    const avgDimensionsRow = db.prepare(`
      SELECT 
        AVG(r.structure_score) AS structure,
        AVG(r.analysis_score) AS analysis,
        AVG(r.communication_score) AS communication,
        AVG(r.creativity_score) AS creativity
      FROM responses r
      JOIN sessions s ON r.session_id = s.id
      WHERE s.user_id = ? AND s.avg_score IS NOT NULL
    `).get(userId);

    const averages = {
      structure: avgDimensionsRow && avgDimensionsRow.structure !== null ? parseFloat(avgDimensionsRow.structure.toFixed(2)) : 0,
      analysis: avgDimensionsRow && avgDimensionsRow.analysis !== null ? parseFloat(avgDimensionsRow.analysis.toFixed(2)) : 0,
      communication: avgDimensionsRow && avgDimensionsRow.communication !== null ? parseFloat(avgDimensionsRow.communication.toFixed(2)) : 0,
      creativity: avgDimensionsRow && avgDimensionsRow.creativity !== null ? parseFloat(avgDimensionsRow.creativity.toFixed(2)) : 0
    };

    // Sessions by type
    const sessionsByType = db.prepare(`
      SELECT type, COUNT(*) AS count FROM sessions 
      WHERE user_id = ? AND avg_score IS NOT NULL 
      GROUP BY type
    `).all(userId);

    // Recent trend (last 10 sessions)
    const trend = db.prepare(`
      SELECT * FROM (
        SELECT id, completed_at, avg_score, type
        FROM sessions
        WHERE user_id = ? AND avg_score IS NOT NULL
        ORDER BY completed_at DESC
        LIMIT 10
      ) ORDER BY completed_at ASC
    `).all(userId);

    // Day streak calculation
    // Look at unique days of active sessions
    const activeDates = db.prepare(`
      SELECT DISTINCT date(completed_at) AS active_date FROM sessions
      WHERE user_id = ? AND avg_score IS NOT NULL
      ORDER BY active_date DESC
    `).all(userId);

    let streak = 0;
    if (activeDates.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      
      let lastDate = activeDates[0].active_date;
      
      // Streak continues only if they practiced today or yesterday
      if (lastDate === today || lastDate === yesterday) {
        streak = 1;
        for (let i = 1; i < activeDates.length; i++) {
          const prevDate = new Date(lastDate);
          const currDate = new Date(activeDates[i].active_date);
          const diffTime = Math.abs(prevDate - currDate);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          if (diffDays === 1) {
            streak++;
            lastDate = activeDates[i].active_date;
          } else if (diffDays === 0) {
            continue; // Same day session, ignore
          } else {
            break; // Gap, stop counting
          }
        }
      }
    }

    res.json({
      success: true,
      data: {
        totalSessions,
        totalQuestions,
        avgOverall,
        averages,
        sessionsByType,
        trend,
        streak
      }
    });
  } catch (err) {
    console.error('Get stats error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to retrieve user statistics'
    });
  }
});

module.exports = router;
