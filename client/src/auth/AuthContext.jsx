import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  signIn,
  signUp,
  confirmSignUp,
  resendSignUpCode,
  resetPassword,
  confirmResetPassword,
  signOut,
  getCurrentUser,
  fetchUserAttributes,
} from 'aws-amplify/auth';
import { envStatus } from '../config/amplify';

const AuthContext = createContext(null);

const isDevPreview =
  import.meta.env.DEV && import.meta.env.VITE_DEV_PREVIEW === 'true';

const DEV_SESSION_FLAG = 'secret_santa_dev_signed_in';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (isDevPreview && sessionStorage.getItem(DEV_SESSION_FLAG) === '1') {
      const { getPreviewUser } = await import('../dev/previewStore');
      const previewUser = getPreviewUser();
      setUser(previewUser);
      setLoading(false);
      return previewUser;
    }

    if (!envStatus.userPoolId || !envStatus.userPoolClientId) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const current = await getCurrentUser();
      const attrs = await fetchUserAttributes().catch(() => ({}));
      const nextUser = {
        userId: current.userId,
        email: attrs.email || current.signInDetails?.loginId || '',
        name: attrs.name || attrs.email || 'Member',
      };
      setUser(nextUser);
      return nextUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  async function enterDevPreview({ seedSample = false } = {}) {
    if (!isDevPreview) return null;
    const { getPreviewUser, seedSamplePreviewEvent } = await import('../dev/previewStore');
    if (seedSample) {
      seedSamplePreviewEvent();
    }
    sessionStorage.setItem(DEV_SESSION_FLAG, '1');
    const previewUser = getPreviewUser();
    setUser(previewUser);
    return previewUser;
  }

  async function login(email, password) {
    const result = await signIn({ username: email, password });
    if (result.isSignedIn) {
      return refreshUser();
    }
    return result;
  }

  async function register({ email, password, name }) {
    return signUp({
      username: email,
      password,
      options: {
        userAttributes: {
          email,
          ...(name ? { name } : {}),
        },
      },
    });
  }

  async function confirmRegistration(email, code) {
    return confirmSignUp({ username: email, confirmationCode: code });
  }

  async function resendCode(email) {
    return resendSignUpCode({ username: email });
  }

  async function requestPasswordReset(email) {
    return resetPassword({ username: email });
  }

  async function confirmPasswordReset(email, code, newPassword) {
    return confirmResetPassword({
      username: email,
      confirmationCode: code,
      newPassword,
    });
  }

  async function logout() {
    if (isDevPreview && sessionStorage.getItem(DEV_SESSION_FLAG) === '1') {
      sessionStorage.removeItem(DEV_SESSION_FLAG);
      setUser(null);
      return;
    }
    await signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured: envStatus.isConfigured || isDevPreview,
        isDevPreview,
        enterDevPreview,
        login,
        register,
        confirmRegistration,
        resendCode,
        requestPasswordReset,
        confirmPasswordReset,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
