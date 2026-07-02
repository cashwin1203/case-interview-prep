const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getAIFeedback } = require('../services/gemini');
const { db } = require('../db');

const router = express.Router();

// POST /api/ai/feedback - Get AI evaluation of an answer
router.post('/feedback', requireAuth, async (req, res) => {
  try {
    const { question_id, user_answer } = req.body;

    if (!question_id || !user_answer) {
      return res.status(400).json({
        success: false,
        error: 'Question ID and user answer are required'
      });
    }

    // Retrieve question from database
    const question = db.prepare('SELECT prompt, ideal_answer FROM questions WHERE id = ?').get(question_id);
    if (!question) {
      return res.status(404).json({
        success: false,
        error: 'Question not found'
      });
    }

    const feedback = await getAIFeedback(question.prompt, question.ideal_answer, user_answer);

    res.json({
      success: true,
      data: { feedback }
    });
  } catch (err) {
    console.error('AI feedback route error:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to generate AI feedback'
    });
  }
});

module.exports = router;
