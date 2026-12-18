'use strict';

const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

/**
 * Create a Cognito RS256 JWT verifier backed by the User Pool's public JWKS endpoint.
 * Used by local devServer.js (in AWS, API Gateway's Cognito JWT Authorizer verifies tokens).
 */
function createCognitoJwtVerifier({ region, userPoolId, clientId, fetchFn = fetch }) {
  if (!region || !userPoolId) {
    return null;
  }

  const issuer = `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`;
  const jwksUrl = `${issuer}/.well-known/jwks.json`;
  const keyCache = new Map();

  async function getSigningKey(kid) {
    if (keyCache.has(kid)) {
      return keyCache.get(kid);
    }

    const res = await fetchFn(jwksUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch Cognito JWKS (${res.status})`);
    }
    const { keys = [] } = await res.json();
    keyCache.clear();
    for (const jwk of keys) {
      if (jwk.kid) {
        const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
        keyCache.set(jwk.kid, publicKey);
      }
    }
    return keyCache.get(kid) || null;
  }

  return async function verifyBearerToken(authHeader) {
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) return null;

    const decoded = jwt.decode(token, { complete: true });
    const kid = decoded?.header?.kid;
    if (!kid) return null;

    const publicKey = await getSigningKey(kid);
    if (!publicKey) return null;

    const verifyOptions = {
      algorithms: ['RS256'],
      issuer,
      ...(clientId ? { audience: clientId } : {}),
    };

    const payload = jwt.verify(token, publicKey, verifyOptions);
    if (!payload || typeof payload.sub !== 'string') {
      return null;
    }

    return {
      userId: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      name: typeof payload.name === 'string' ? payload.name : null,
    };
  };
}

module.exports = {
  createCognitoJwtVerifier,
};
