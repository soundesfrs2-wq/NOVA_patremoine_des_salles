const express = require('express');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const registerApi = require('./src/routes/api');
const { readStore, writeStore, evaluateEscalationsAndRecurrence } = require('./src/lib/store');

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

const PORT = process.env.PORT || 4005;

process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED_REJECTION]', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT_EXCEPTION]', err);
});

app.use((err, req, res, next) => {
  console.error('[API_ERROR]', err && err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Erreur interne du serveur', detail: err && err.message });
});

if (require.main === module) {
  registerApi(app);
  app.listen(PORT, () => {
    console.log(`Module Maintenance & Calendar listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
module.registerApi = registerApi;
module.store = { readStore, writeStore, evaluateEscalationsAndRecurrence };
