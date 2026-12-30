import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { AuthUser, AuthSession } from '../types';
import {
  getSession as apiGetSession,
  signIn as apiSignIn,
  demoSignIn as apiDemoSignIn,
  signUp as apiSignUp,
  signOut as apiSignOut,
  getStoredAuthToken,
} from '../utils/api';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextType {
  session: AuthSession | null;
  user: AuthUser | null;
  status: AuthStatus;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalTab: 'signin' | 'signup';
  openAuthModal: (tab?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  signIn: (credentials: { email: string; password: string }) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; email?: string }>;
  demoSignIn: (account: 'admin' | 'candidate') => Promise<{ success: boolean; error?: string }>;
  signUp: (payload: { name: string; email: string; password: string; targetExam?: string; institutionOrOrg?: string }) => Promise<{ success: boolean; error?: string; requiresVerification?: boolean; message?: string; verificationUrl?: string; email?: string }>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Local fallback storage key for offline session resilience
const CACHED_USER_KEY = 'itprepbd_cached_user';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');

  // Load active session on initial mount
  const refreshSession = useCallback(async () => {
    try {
      const token = getStoredAuthToken();
      if (!token) {
        // Check if there is an offline cached user
        const cached = localStorage.getItem(CACHED_USER_KEY);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            setSession({ user: parsed, expires: new Date(Date.now() + 86400000).toISOString() });
            setStatus('authenticated');
            return;
          } catch {
            // ignore
          }
        }
        setSession(null);
        setStatus('unauthenticated');
        return;
      }

      const activeSession = await apiGetSession();
      if (activeSession && activeSession.user) {
        setSession(activeSession);
        setStatus('authenticated');
        localStorage.setItem(CACHED_USER_KEY, JSON.stringify(activeSession.user));
      } else {
        setSession(null);
        setStatus('unauthenticated');
        localStorage.removeItem(CACHED_USER_KEY);
      }
    } catch (err) {
      console.warn('[NextAuth] Error checking session:', err);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const openAuthModal = (tab: 'signin' | 'signup' = 'signin') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const handleSignIn = async (credentials: { email: string; password: string }) => {
    const res = await apiSignIn(credentials);
    if (res.success && res.user) {
      const newSession: AuthSession = {
        user: res.user,
        expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        token: res.token,
      };
      setSession(newSession);
      setStatus('authenticated');
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(res.user));
      setIsAuthModalOpen(false);
      return { success: true };
    }
    return {
      success: false,
      error: res.error,
      requiresVerification: res.requiresVerification,
      email: res.email || credentials.email,
    };
  };

  const handleDemoSignIn = async (account: 'admin' | 'candidate') => {
    const res = await apiDemoSignIn(account);
    if (res.success && res.user) {
      const newSession: AuthSession = {
        user: res.user,
        expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        token: res.token,
      };
      setSession(newSession);
      setStatus('authenticated');
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(res.user));
      setIsAuthModalOpen(false);
      return { success: true };
    }
    return { success: false, error: res.error };
  };

  const handleSignUp = async (payload: {
    name: string;
    email: string;
    password: string;
    targetExam?: string;
    institutionOrOrg?: string;
  }) => {
    const res = await apiSignUp(payload);
    if (res.success && res.requiresVerification) {
      return {
        success: true,
        requiresVerification: true,
        message: res.message,
        verificationUrl: res.verificationUrl,
        email: payload.email,
      };
    }

    if (res.success && res.user) {
      const newSession: AuthSession = {
        user: res.user,
        expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        token: res.token,
      };
      setSession(newSession);
      setStatus('authenticated');
      localStorage.setItem(CACHED_USER_KEY, JSON.stringify(res.user));
      setIsAuthModalOpen(false);
      return { success: true };
    }
    return { success: false, error: res.error };
  };

  const handleSignOut = async () => {
    await apiSignOut();
    localStorage.removeItem(CACHED_USER_KEY);
    setSession(null);
    setStatus('unauthenticated');
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user || null,
        status,
        isLoading: status === 'loading',
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        signIn: handleSignIn,
        demoSignIn: handleDemoSignIn,
        signUp: handleSignUp,
        signOut: handleSignOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Main hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// NextAuth standard useSession() hook signature
export const useSession = () => {
  const context = useContext(AuthContext);
  if (!context) {
    return { data: null, status: 'unauthenticated' as const, update: async () => {} };
  }
  return {
    data: context.session,
    status: context.status,
    update: context.refreshSession,
  };
};
