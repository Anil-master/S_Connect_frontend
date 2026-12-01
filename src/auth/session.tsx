import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { api, refreshSession, setSessionExpiredHandler } from '@/api/client';
import { keys, type Schemas } from '@/api/hooks';
import { toast } from '@/components/Toast';

import { COMPANION_ROLE, rolesFromAccessToken } from './jwt';
import { loadMode, saveMode, type AppMode } from './modeStore';
import { tokenStore } from './tokenStore';

type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; userId: string; phone: string; roles: string[]; mode: AppMode };

type SessionContextValue = {
  state: SessionState;
  signIn: (tokens: Schemas['Tokens'], phone: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Switch customer/companion mode (remembered). Companion mode needs the companion role. */
  setMode: (mode: AppMode) => Promise<void>;
  /**
   * Re-read roles from the stored access token; with `refresh`, first get new tokens from the
   * server (a role granted on approval only appears in a newly issued token). Returns the roles.
   */
  reloadRoles: (opts?: { refresh?: boolean }) => Promise<string[]>;
};

/** Companion mode only makes sense with the companion role; otherwise start as a customer. */
function effectiveMode(mode: AppMode, roles: string[]): AppMode {
  return mode === 'companion' && roles.includes(COMPANION_ROLE) ? 'companion' : 'customer';
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    Promise.all([tokenStore.load(), loadMode()]).then(
      ([s, mode]) => {
        if (!alive) return;
        if (!s) {
          setState({ status: 'signedOut' });
          return;
        }
        const roles = rolesFromAccessToken(s.accessToken);
        setState({
          status: 'signedIn',
          userId: s.userId,
          phone: s.phone,
          roles,
          mode: effectiveMode(mode, roles),
        });
      },
      () => alive && setState({ status: 'signedOut' }),
    );
    return () => {
      alive = false;
    };
  }, []);

  // Refresh failed inside the API client: the stored session is already cleared.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      qc.clear();
      setState({ status: 'signedOut' });
      toast.info('Your session ended. Please sign in again.');
    });
    return () => setSessionExpiredHandler(() => {});
  }, [qc]);

  const signIn = useCallback(
    async (tokens: Schemas['Tokens'], phone: string) => {
      await tokenStore.save({
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        userId: tokens.user_id,
        phone,
      });
      qc.clear();
      // Seed the verification status the backend just returned; the query refreshes it later.
      qc.setQueryData(keys.verification, { status: tokens.customer_verification });
      const roles = rolesFromAccessToken(tokens.access_token);
      const mode = effectiveMode(await loadMode(), roles);
      setState({ status: 'signedIn', userId: tokens.user_id, phone, roles, mode });
    },
    [qc],
  );

  const setMode = useCallback(async (mode: AppMode) => {
    await saveMode(mode);
    setState((s) => (s.status === 'signedIn' ? { ...s, mode: effectiveMode(mode, s.roles) } : s));
  }, []);

  const reloadRoles = useCallback(async (opts?: { refresh?: boolean }) => {
    if (opts?.refresh) await refreshSession();
    const roles = rolesFromAccessToken((await tokenStore.load())?.accessToken);
    setState((s) =>
      s.status === 'signedIn' ? { ...s, roles, mode: effectiveMode(s.mode, roles) } : s,
    );
    return roles;
  }, []);

  const signOut = useCallback(async () => {
    const s = await tokenStore.load();
    if (s) {
      // Best effort: revoke the refresh token on the server. Signing out locally always works.
      await api
        .POST('/api/v1/auth/logout', { body: { refresh_token: s.refreshToken } })
        .catch(() => undefined);
    }
    await tokenStore.clear();
    qc.clear();
    setState({ status: 'signedOut' });
  }, [qc]);

  const value = useMemo(
    () => ({ state, signIn, signOut, setMode, reloadRoles }),
    [state, signIn, signOut, setMode, reloadRoles],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/**
 * The signed-in user, for screens behind the signed-in guard. Returns empty values for the one
 * render a protected screen may get while signing out, instead of crashing.
 */
export function useSignedInUser(): {
  userId: string;
  phone: string;
  roles: string[];
  mode: AppMode;
  isCompanion: boolean;
} {
  const { state } = useSession();
  return state.status === 'signedIn'
    ? {
        userId: state.userId,
        phone: state.phone,
        roles: state.roles,
        mode: state.mode,
        isCompanion: state.roles.includes(COMPANION_ROLE),
      }
    : { userId: '', phone: '', roles: [], mode: 'customer', isCompanion: false };
}
