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

  return {
    nodeEnv: env.NODE_ENV || 'development',
    appEnv,
    port: Number(env.PORT || 4000),
    awsRegion: region,
    dynamoDbEndpoint: env.DYNAMODB_ENDPOINT || null,
    allowedOrigin: env.ALLOWED_ORIGIN || 'http://localhost:5173',
    cognito: {
      userPoolId: env.COGNITO_USER_POOL_ID || null,
      clientId: env.COGNITO_CLIENT_ID || null,
    },
    tables,
  };
}

module.exports = {
  getConfig,
};
