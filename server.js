require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const path    = require('path');

const { testConnection }    = require('./config/db');
const apiRoutes             = require('./routes/api');
const { general }           = require('./middleware/rateLimit');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security ─────────────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? [process.env.FRONTEND_URL, /\.vercel\.app$/].filter(Boolean)
    : '*',
  credentials: true,
}));
app.use(express.json({ limit: '10kb' }));
app.use(general);

// ── Static frontend files ─────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ── API ───────────────────────────────────────────────────────────────────────
app.use('/api', apiRoutes);

// ── SPA fallback — serves index.html for all non-API routes ──────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
async function start() {
  const dbOk = await testConnection();
  if (!dbOk) {
    console.warn('⚠️  Starting without DB — check your .env credentials');
  }
  app.listen(PORT, () => {
    console.log(`🚀  Server  →  http://localhost:${PORT}`);
    console.log(`   API      →  http://localhost:${PORT}/api/health`);
  });
}

// Allow Vercel serverless export too
module.exports = app;
if (require.main === module) start();
