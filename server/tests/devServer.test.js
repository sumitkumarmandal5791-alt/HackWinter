'use strict';

const crypto = require('node:crypto');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { createCognitoJwtVerifier } = require('../src/middleware/cognitoJwtVerifier');
const { createDevServerApp } = require('../src/devServer');
const { getConfig } = require('../src/config/env');
const { createMockDynamoClient } = require('./helpers/mockDynamoClient');
const { createLambdaInvoker } = require('./helpers/invokeLambdaApp');

describe('cognitoJwtVerifier', () => {
  it('verifies a valid RS256 Cognito JWT against JWKS and rejects invalid tokens', async () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
    });
    const publicJwk = publicKey.export({ format: 'jwk' });
    publicJwk.kid = 'test-key-1';
    publicJwk.use = 'sig';
    publicJwk.alg = 'RS256';

    const region = 'ap-southeast-2';
    const userPoolId = 'ap-southeast-2_TestPool';
    const clientId = 'test-client-123';
    const issuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;

    const verifier = createCognitoJwtVerifier({
      region,
      userPoolId,
      clientId,
      fetchFn: async () => ({
        ok: true,
        json: async () => ({ keys: [publicJwk] }),
      }),
    });

    const token = jwt.sign(
      { sub: 'u-123', email: 'sumit@example.com', name: 'Sumit' },
      privateKey,
      { algorithm: 'RS256', keyid: 'test-key-1', issuer, audience: clientId, expiresIn: '5m' }
    );

    const verified = await verifier(`Bearer ${token}`);
    assert.deepEqual(verified, {
      userId: 'u-123',
      email: 'sumit@example.com',
      name: 'Sumit',
    });

    assert.equal(await verifier('Bearer bad.token.value'), null);
    assert.equal(await verifier(undefined), null);
  });
});

describe('devServer routing & fail-closed auth', () => {
  it('serves /health, rejects unauthenticated requests, and routes across all 4 backend apps', async () => {
    const config = getConfig({
      AWS_REGION: 'ap-southeast-2',
      APP_ENV: 'dev',
      ASSIGNMENTS_TABLE: 'SecretSanta-Assignments-dev',
    });
    const docClient = createMockDynamoClient(config.tables);

    const { app } = createDevServerApp({
      config,
      docClient,
      verifyToken: async (authHeader) => {
        if (!authHeader) return null;
        return JSON.parse(authHeader.replace(/^Bearer\s+/i, ''));
      },
    });

    const invoke = createLambdaInvoker(app);

    // Custom helper using Bearer JSON for devServer test
    async function callAs(path, { method = 'GET', user = null, body = undefined } = {}) {
      const serverlessHttp = require('serverless-http');
      const sls = serverlessHttp(app);
      const [rawPath, rawQueryString = ''] = path.split('?');
      const res = await sls(
        {
          version: '2.0',
          rawPath,
          rawQueryString,
          headers: {
            'content-type': 'application/json',
            ...(user ? { authorization: `Bearer ${JSON.stringify(user)}` } : {}),
          },
          requestContext: {
            http: { method, path: rawPath, protocol: 'HTTP/1.1', sourceIp: '127.0.0.1' },
          },
          ...(body !== undefined ? { body: JSON.stringify(body), isBase64Encoded: false } : {}),
        },
        {}
      );
      return { status: res.statusCode, data: res.body ? JSON.parse(res.body) : null };
    }

    assert.ok(invoke);

    const health = await callAs('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const unauth = await callAs('/events');
    assert.equal(unauth.status, 401);

    const org = { userId: 'u-org', email: 'org@example.com', name: 'Org' };
    const a = { userId: 'u-a', email: 'a@example.com', name: 'Alice' };
    const b = { userId: 'u-b', email: 'b@example.com', name: 'Bob' };

    const created = await callAs('/events', {
      method: 'POST',
      user: org,
      body: { name: 'Local Test Event', budget: 500, organizerParticipates: true },
    });
    assert.equal(created.status, 201);
    const ev = created.data.event;

    await callAs(`/invites/${ev.inviteCode}/join`, { method: 'POST', user: a, body: {} });
    await callAs(`/invites/${ev.inviteCode}/join`, { method: 'POST', user: b, body: {} });

    const draw = await callAs(`/events/${ev.eventId}/draw`, { method: 'POST', user: org });
    assert.equal(draw.status, 201);

    const match = await callAs(`/events/${ev.eventId}/my-match`, { user: a });
    assert.equal(match.status, 200);
    assert.ok(match.data.recipient.userId);
  });
});
