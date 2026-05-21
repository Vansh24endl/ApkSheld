const express = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('../middleware/auth');
const { askGemini } = require('../services/ai.service');

const router = express.Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: {
    error: 'Too many AI requests'
  }
});

router.post('/chat', auth, limiter, async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        error: 'Prompt is required'
      });
    }

    const result = await askGemini(prompt);

    return res.json(result);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: 'AI request failed'
    });
  }
});

module.exports = router;