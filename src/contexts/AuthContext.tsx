import React, { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { isFirebaseEnabled, loadAuth } from '../firebase';
import { getGuestChoiceStored } from '../utils/guestChoice';

/**
 * Records that this browser has had a signed-in session, so a returning user
 * can be waited for while a first-time visitor or guest is not. Without it we
 * would either block every cold start on the auth download, or briefly show
 * the signed-out screen to someone who is signed in.
 */
const HAD_SESSION_KEY = 'growday_had_session';

function readHadSession(): boolean {
  try {
    return localStorage.getItem(HAD_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function writeHadSession(hasSession: boolean): void {
  try {
    if (hasSession) localStorage.setItem(HAD_SESSION_KEY, '1');
    else localStorage.removeItem(HAD_SESSION_KEY);
  } catch {
    // Storage can be unavailable (private mode); the hint is optional.
  }
}

type AuthContextType = {
  user: User | null;
  authLoading: boolean;
  /** True only while a *previously signed-in* user is still being restored. */
  authPending: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  isFirebaseEnabled: boolean;
  signInLoading: boolean;
  signInError: string | null;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hadSession] = useState(readHadSession);
  /**
   * There is nothing to restore when Firebase is unconfigured, nor for someone
   * who chose to stay a guest and has never signed in here — in both cases we
   * start settled and never fetch the auth SDK. Signing in later still works:
   * signInWithGoogle loads it on demand.
   */
  const [shouldRestoreSession] = useState(
    () => isFirebaseEnabled && (readHadSession() || !getGuestChoiceStored()),
  );
  const [authLoading, setAuthLoading] = useState(shouldRestoreSession);
  const [signInLoading, setSignInLoading] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  useEffect(() => {
    if (!shouldRestoreSession) return;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      try {
        const [auth, { onAuthStateChanged }] = await Promise.all([
          loadAuth(),
          import('firebase/auth'),
        ]);
        if (cancelled || !auth) return;
        unsubscribe = onAuthStateChanged(auth, (u) => {
          setUser(u);
          setAuthLoading(false);
          writeHadSession(Boolean(u));
        });
      } catch {
        // Offline or blocked: fall through to the local-only experience.
        if (!cancelled) setAuthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [shouldRestoreSession]);

  const signInWithGoogle = useCallback(async () => {
    setSignInError(null);
    setSignInLoading(true);
    try {
      const [auth, { signInWithPopup, GoogleAuthProvider }] = await Promise.all([
        loadAuth(),
        import('firebase/auth'),
      ]);
      if (!auth) return;
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Sign-in failed';
      setSignInError(message);
    } finally {
      setSignInLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    const [auth, { signOut: firebaseSignOut }] = await Promise.all([
      loadAuth(),
      import('firebase/auth'),
    ]);
    if (!auth) return;
    await firebaseSignOut(auth);
    writeHadSession(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        authPending: authLoading && hadSession,
        signInWithGoogle,
        signOut,
        isFirebaseEnabled,
        signInLoading,
        signInError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
