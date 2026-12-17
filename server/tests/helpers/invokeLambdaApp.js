'use strict';

const serverlessHttp = require('serverless-http');

/**
 * Invoke an Express app wrapped with serverless-http using real API Gateway HTTP API v2 events.
 * Tests the exact Cognito JWT Authorizer claim path without binding TCP ports.
 */
function createLambdaInvoker(app) {
  const slsHandler = serverlessHttp(app);

  return async function invoke(pathWithQuery, { method = 'GET', user = null, body = undefined } = {}) {
    const [rawPath, rawQueryString = ''] = pathWithQuery.split('?');
    const event = {
      version: '2.0',
      routeKey: `${method} ${rawPath}`,
      rawPath,
      rawQueryString,
      headers: {
        'content-type': 'application/json',
      },
      requestContext: {
        accountId: '000000000000',
        apiId: 'test-api',
        stage: 'test',
        http: {
          method,
          path: rawPath,
          protocol: 'HTTP/1.1',
          sourceIp: '127.0.0.1',
        },
        ...(user
          ? {
              authorizer: {
                jwt: {
                  claims: {
                    sub: user.userId,
                    email: user.email,
                    name: user.name,
                  },
                },
              },
            }
          : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body), isBase64Encoded: false } : {}),
    };

    const response = await slsHandler(event, {});
    return {
      status: response.statusCode,
      data: response.body ? JSON.parse(response.body) : null,
    };
  };
}

module.exports = {
  createLambdaInvoker,
};
