'use strict';

const express = require('express');
const cors = require('cors');
const { createAuthMiddleware } = require('../middleware/auth');

/**
 * Create a base Express app configured with CORS, JSON parsing, and Cognito auth.
 */
function createAuthenticatedApp(config, authExtractor) {
  const app = express();
  app.use(
    cors({
      origin: config.allowedOrigin,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
    })
  );
  app.use(express.json({ limit: '64kb' }));
  app.use(createAuthMiddleware(authExtractor));
  return app;
}

module.exports = {
  createAuthenticatedApp,
};
