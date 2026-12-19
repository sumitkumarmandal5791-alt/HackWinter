'use strict';

const express = require('express');
const cors = require('cors');
const serverlessHttp = require('serverless-http');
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

/**
 * Wrap a Lambda Express app factory with serverless-http and strip API Gateway
 * stage prefixes (e.g. /dev or /prod) when StageName is not $default.
 */
function createLambdaHandler(createApp) {
  let cachedHandler = null;
  return (event, context) => {
    if (!cachedHandler) {
      cachedHandler = serverlessHttp(createApp(), {
        request(req, evt) {
          const stage = evt?.requestContext?.stage;
          if (stage && stage !== '$default' && req.url && req.url.startsWith(`/${stage}`)) {
            req.url = req.url.slice(stage.length + 1) || '/';
          }
        },
      });
    }
    return cachedHandler(event, context);
  };
}

module.exports = {
  createAuthenticatedApp,
  createLambdaHandler,
};
