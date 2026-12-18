import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  signIn,
  signUp,
  confirmSignUp,
  resendSignUpCode,
  signOut,
  getCurrentUser,
  fetchUserAttributes,
} from 'aws-amplify/auth';
import { envStatus } from '../config/amplify';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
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
        name: attrs.name || attrs.email || 'Secret Santa Member',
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

  async function logout() {
    await signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured: envStatus.isConfigured,
        login,
        register,
        confirmRegistration,
        resendCode,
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
