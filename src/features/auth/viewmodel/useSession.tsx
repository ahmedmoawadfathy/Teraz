import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { reportError } from '@/core/errors/AppError';
import type { User } from '@/features/profile/model/types';
import * as auth from '@/features/auth/model/authRepository';

type SessionStatus = 'loading' | 'signedOut' | 'signedIn' | 'error';

type SessionValue = {
  status: SessionStatus;
  user: User | null;
  startupError: string | null;
  signIn: (email: string, password: string) => Promise<User>;
  register: (account: auth.NewAccount) => Promise<User>;
  signOut: () => Promise<void>;
  setUser: (user: User) => void;
  retry: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

/** App-wide ViewModel that owns "who is logged in". Restores the saved session on launch. */
export function SessionProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUserState] = useState<User | null>(null);
  const [startupError, setStartupError] = useState<string | null>(null);

  const restore = useCallback(() => {
    setStatus('loading');
    setStartupError(null);
    auth
      .restoreSession()
      .then((saved) => {
        setUserState(saved);
        setStatus(saved ? 'signedIn' : 'signedOut');
      })
      .catch((error) => {
        setStartupError(reportError('restoreSession', error));
        setStatus('error');
      });
  }, []);

  useEffect(restore, [restore]);

  async function signIn(email: string, password: string) {
    const signedIn = await auth.signIn(email, password);
    setUserState(signedIn);
    setStatus('signedIn');
    return signedIn;
  }

  async function signOut() {
    try {
      await auth.signOut();
    } finally {
      // Even if the DB write fails we still log the user out of this screen.
      setUserState(null);
      setStatus('signedOut');
    }
  }

  return (
    <SessionContext.Provider
      value={{
        status,
        user,
        startupError,
        signIn,
        register: auth.createAccount,
        signOut,
        setUser: setUserState,
        retry: restore,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be inside SessionProvider');
  return value;
}
