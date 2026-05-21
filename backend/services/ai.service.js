const axios = require('axios');

async function askGemini(prompt) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ]
      }
    );

    return response.data;
  } catch (error) {
    console.error('Gemini Error:', error.response?.data || error.message);
    throw new Error('AI request failed');
  }
}

module.exports = { askGemini };