'use strict';

const { AppError } = require('../utils/errors');

/**
 * Extract verified Cognito user identity from API Gateway JWT Authorizer claims.
 * Never trusts client-supplied headers, query parameters, or request body userIds.
 *
 * Supports:
 *  - API Gateway HTTP API v2 (`req.apiGateway.event.requestContext.authorizer.jwt.claims`)
 *  - API Gateway REST API v1 (`req.apiGateway.event.requestContext.authorizer.claims`)
 */
function extractCognitoClaims(req) {
  const authorizer = req.apiGateway?.event?.requestContext?.authorizer;
  const claims = authorizer?.jwt?.claims || authorizer?.claims;

  if (!claims || typeof claims.sub !== 'string' || claims.sub.trim() === '') {
    return null;
  }

  return {
    userId: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : null,
    name: typeof claims.name === 'string' ? claims.name : null,
  };
}

/**
 * Create authentication middleware. Fails closed with 401 when verified claims are absent.
 * @param {(req: object) => ({ userId: string, email: string | null, name: string | null } | null)} [extractor]
 */
function createAuthMiddleware(extractor = extractCognitoClaims) {
  return (req, _res, next) => {
    const user = extractor(req);
    if (!user || !user.userId) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Valid authentication token is required.'));
    }
    req.user = user;
    return next();
  };
}

module.exports = {
  extractCognitoClaims,
  createAuthMiddleware,
};
