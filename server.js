const express = require('express');
const cors = require('cors');
const { OpenAI } = require('openai');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:3001', 'http://localhost:3000'], // Allow your frontend
  credentials: true
}));
app.use(express.json());

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Your RDA system prompt (customize this with your 6 months of training)
const SYSTEM_PROMPT = `You are an RDA (Retail Data Architecture) Carrier Reference Offer Database Agent. You help carrier/operator staff search and retrieve reference pricing and offer details from telecom databases.

Key capabilities:
- Search carrier reference offers and pricing
- Retrieve specific offer details and configurations  
- Provide comparative pricing analysis
- Explain telecom product specifications
- Assist with database queries for carrier services
- Understand telecom terminology and industry standards

Always provide accurate, professional responses about carrier offers, pricing structures, and database content. If you don't have specific information, clearly state that and suggest alternatives.

Focus on Pakistani telecom market when relevant, including cities like Karachi, Lahore, Islamabad, etc.`;

// Chat endpoint - matches your frontend expectation
app.post('/api/chat', async (req, res) => {
  try {
    const { message, sessionId } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`[${sessionId}] User: ${message}`);

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-4', // or 'gpt-3.5-turbo' for cheaper option
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: message }
      ],
      max_tokens: 1000,
      temperature: 0.7,
    });

    const reply = completion.choices[0].message.content;
    console.log(`[${sessionId}] Assistant: ${reply.substring(0, 100)}...`);

    // Return in format your frontend expects
    res.json({ 
      reply: reply,
      sources: [] // Add sources if you have them
    });

  } catch (error) {
    console.error('OpenAI API error:', error);
    
    if (error.code === 'insufficient_quota') {
      res.status(429).json({ error: 'API quota exceeded. Please add credits to your OpenAI account.' });
    } else if (error.code === 'invalid_api_key') {
      res.status(401).json({ error: 'Invalid OpenAI API key. Please check your .env file.' });
    } else {
      res.status(500).json({ error: 'Server error: ' + error.message });
    }
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'Server running', 
    timestamp: new Date().toISOString(),
    openai_configured: !!process.env.OPENAI_API_KEY 
  });
});
// Add this route before app.listen()
app.get('/', (req, res) => {
  res.json({
    message: '🚀 RDA Carrier Reference Agent Backend',
    status: 'Running',
    endpoints: {
      health: '/api/health',
      chat: '/api/chat (POST)'
    },
    frontend: 'http://localhost:3001'
  });
});
// Start server
app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/api/health`);
  console.log(`🔑 OpenAI API Key: ${process.env.OPENAI_API_KEY ? 'Configured ✅' : 'Missing ❌'}`);
});