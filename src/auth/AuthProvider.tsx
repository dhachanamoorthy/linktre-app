import { useQueryClient } from '@tanstack/react-query';
import { onAuthStateChanged, signOut as firebaseSignOut, type User as FirebaseUser } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { auth } from '../lib/firebase';
import { queryKeys } from '../lib/queries';

interface AuthContextValue {
  /** Firebase user; null when signed out. */
  user: FirebaseUser | null;
  /** True until Firebase has restored (or ruled out) a session. */
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Tracks the Firebase session. On sign-in it calls POST /me/sync, which creates the
 * Firestore profile on first login, and primes the `me` query with the result.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(
    () =>
      onAuthStateChanged(auth, async (next) => {
        if (next) {
          try {
            queryClient.setQueryData(queryKeys.me, await api.syncMe());
          } catch {
            // The `me` query will retry and show the error.
          }
        } else {
          queryClient.clear();
        }
        setUser(next);
        setLoading(false);
      }),
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const value = useMemo(() => ({ user, loading, signOut }), [user, loading, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
