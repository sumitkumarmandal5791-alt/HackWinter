import { Amplify } from 'aws-amplify';

const region = import.meta.env.VITE_AWS_REGION;
const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const userPoolClientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
const apiUrl = import.meta.env.VITE_API_URL;

export const envStatus = {
  region,
  userPoolId,
  userPoolClientId,
  apiUrl,
  isConfigured: Boolean(region && userPoolId && userPoolClientId && apiUrl),
};

export function configureAmplify() {
  if (!userPoolId || !userPoolClientId) {
    return false;
  }

  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
        loginWith: {
          email: true,
        },
      },
    },
  });
  return true;
}
