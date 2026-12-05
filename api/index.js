const express = require('express');

const app = express();

// Re-exporting this file is only useful if the full Express app is
// initialized in the repository's server.js module.
module.exports = app;
