// Vercel entry point. The legacy server starts itself with app.listen();
// capture the Express app instead so Vercel can invoke it as a function.
const express = require('express');
const fs = require('fs');
const multer = require('multer');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const dataDir = path.join(repoRoot, 'data');
const uploadsDir = path.join(repoRoot, 'uploads');
const storeFile = path.join(dataDir, 'store.json');

// Vercel's deployment filesystem is read-only. The app can use PostgreSQL
// when DATABASE_URL is configured; local JSON writes are intentionally skipped.
const originalMkdirSync = fs.mkdirSync;
fs.mkdirSync = function (directory, ...args) {
  const resolved = path.resolve(directory);
  if (resolved === dataDir || resolved === uploadsDir) return undefined;
  return originalMkdirSync.call(this, directory, ...args);
};

const originalWriteFileSync = fs.writeFileSync;
fs.writeFileSync = function (file, ...args) {
  if (path.resolve(file) === storeFile) return undefined;
  return originalWriteFileSync.call(this, file, ...args);
};

// Uploaded files cannot be persisted on Vercel's ephemeral filesystem.
// Keep multipart parsing functional in memory; use object storage for durable uploads.
multer.diskStorage = () => multer.memoryStorage();

let app;
const originalListen = express.application.listen;
express.application.listen = function (...args) {
  app = this;
  return { close() {} };
};

try {
  require('../server');
} finally {
  express.application.listen = originalListen;
  fs.mkdirSync = originalMkdirSync;
  fs.writeFileSync = originalWriteFileSync;
}

if (!app) throw new Error('Express app was not initialized by server.js');
module.exports = app;
