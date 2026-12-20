'use strict';

/**
 * Load and validate runtime configuration from environment variables.
 * Never hardcodes environment-specific secrets or fallback production values.
 */
function getConfig(env = process.env) {
  const appEnv = env.APP_ENV || 'dev';
  const region = env.AWS_REGION || env.AWS_DEFAULT_REGION;

  if (!region) {
    throw new Error('Missing required environment variable: AWS_REGION');
  }

  const tables = {
    users: env.USERS_TABLE || `SecretSanta-Users-${appEnv}`,
    events: env.EVENTS_TABLE || `SecretSanta-Events-${appEnv}`,
    participants: env.PARTICIPANTS_TABLE || `SecretSanta-Participants-${appEnv}`,
    restrictions: env.RESTRICTIONS_TABLE || `SecretSanta-Restrictions-${appEnv}`,
    // Intentionally undefined if not granted to a Lambda (e.g. CoreApiFunction).
    assignments: env.ASSIGNMENTS_TABLE || null,
  };

  const amazonCreators = {
    clientId: env.AMAZON_CREATORS_CLIENT_ID || null,
    clientSecret: env.AMAZON_CREATORS_CLIENT_SECRET || null,
    partnerTag: env.AMAZON_CREATORS_PARTNER_TAG || null,
    region: (env.AMAZON_CREATORS_REGION || 'EU').toUpperCase(),
    marketplace: env.AMAZON_CREATORS_MARKETPLACE || 'www.amazon.in',
    tokenUrl: env.AMAZON_CREATORS_TOKEN_URL || null,
    endpoint: env.AMAZON_CREATORS_ENDPOINT || 'https://creatorsapi.amazon/catalog/v1/searchItems',
  };

  const rawOrigins = (env.ALLOWED_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedOrigin = rawOrigins.length <= 1 ? rawOrigins[0] || 'http://localhost:5173' : rawOrigins;

  return {
    nodeEnv: env.NODE_ENV || 'development',
    appEnv,
    port: Number(env.PORT || 4000),
    awsRegion: region,
    dynamoDbEndpoint: env.DYNAMODB_ENDPOINT || null,
    allowedOrigin,
    cognito: {
      userPoolId: env.COGNITO_USER_POOL_ID || null,
      clientId: env.COGNITO_CLIENT_ID || null,
    },
    tables,
    amazonCreators,
  };
}

module.exports = {
  getConfig,
};
