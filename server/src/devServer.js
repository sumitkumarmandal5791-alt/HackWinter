'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { getConfig } = require('./config/env');
const { getDynamoDocumentClient } = require('./db/dynamoClient');
const { createCognitoJwtVerifier } = require('./middleware/cognitoJwtVerifier');
const { createCoreApp } = require('./handlers/coreApi');
const { createDrawApp } = require('./handlers/drawHandler');
const { createDropoutApp } = require('./handlers/dropoutHandler');
const { createMyMatchApp } = require('./handlers/myMatchHandler');

function loadEnvFiles() {
  const candidates = [
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '../../.env'),
  ];
  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false });
    }
  }
}

/**
 * Create the local development Express app mounting all 4 Lambda apps behind Cognito JWT verification.
 * In production AWS, API Gateway routes each endpoint directly to its IAM-isolated Lambda.
 */
function createDevServerApp(deps = {}) {
  loadEnvFiles();
  const config = deps.config || getConfig();
  const docClient = deps.docClient || getDynamoDocumentClient();

  const verifyToken =
    deps.verifyToken ||
    createCognitoJwtVerifier({
      region: config.awsRegion,
      userPoolId: config.cognito.userPoolId,
      clientId: config.cognito.clientId,
    });

  const app = express();
  app.use(
    cors({
      origin: config.allowedOrigin,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
    })
  );

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      appEnv: config.appEnv,
      region: config.awsRegion,
      cognitoConfigured: Boolean(config.cognito.userPoolId && config.cognito.clientId),
      dynamoDbEndpoint: config.dynamoDbEndpoint || 'aws-default',
    });
  });

  // Verify Cognito JWT locally before delegating to the Lambda apps.
  app.use(async (req, res, next) => {
    if (req.method === 'OPTIONS') return next();
    if (!verifyToken) {
      return res.status(401).json({
        error: {
          code: 'COGNITO_NOT_CONFIGURED',
          message:
            'COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID must be configured in .env to authenticate API requests.',
        },
      });
    }
    try {
      const user = await verifyToken(req.headers.authorization);
      if (!user) {
        return res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Valid authentication token is required.',
          },
        });
      }
      req.verifiedUser = user;
      return next();
    } catch {
      return res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid or expired authentication token.',
        },
      });
    }
  });

  const authExtractor = (req) => req.verifiedUser || null;
  const sharedDeps = { config, docClient, authExtractor };

  const drawApp = createDrawApp(sharedDeps);
  const dropoutApp = createDropoutApp(sharedDeps);
  const myMatchApp = createMyMatchApp(sharedDeps);
  const coreApp = createCoreApp(sharedDeps);

  app.post('/events/:eventId/draw', drawApp);
  app.delete('/events/:eventId', dropoutApp);
  app.post('/events/:eventId/leave', dropoutApp);
  app.delete('/events/:eventId/participants/:userId', dropoutApp);
  app.get('/events/:eventId/my-match', myMatchApp);
  app.use(coreApp);

  return { app, config };
}

function startDevServer() {
  const { app, config } = createDevServerApp();
  const server = app.listen(config.port, () => {
    console.info(
      `[server] Secret Santa API listening on http://localhost:${config.port} (env=${config.appEnv}, region=${config.awsRegion})`
    );
    if (!config.cognito.userPoolId || !config.cognito.clientId) {
      console.warn(
        '[server] COGNITO_USER_POOL_ID / COGNITO_CLIENT_ID not set — /health works, protected routes return 401 until Cognito is configured.'
      );
    }
  });
  return server;
}

module.exports = {
  createDevServerApp,
  startDevServer,
};
