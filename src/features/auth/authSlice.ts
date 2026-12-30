import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import type { Role } from '../../types';
import { selectUserById } from '../users/usersSlice';

interface AuthState {
  uid: string | null;
  email: string | null;
  /** false until Firebase has reported the initial auth state (prevents guard flicker) */
  initialized: boolean;
}

const initialState: AuthState = { uid: null, email: null, initialized: false };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authResolved: (state, action: PayloadAction<{ uid: string; email: string } | null>) => {
      state.uid = action.payload?.uid ?? null;
      state.email = action.payload?.email ?? null;
      state.initialized = true;
    },
  },
});

export const { authResolved } = authSlice.actions;
export default authSlice.reducer;

export const selectAuth = (s: RootState) => s.auth;
export const selectCurrentUser = (s: RootState) => (s.auth.uid ? selectUserById(s, s.auth.uid) : undefined);
export const selectCurrentRole = createSelector(
  [selectAuth, selectCurrentUser],
  (auth, user): Role | null => (auth.uid ? (user?.role ?? 'user') : null),
);
export const homeForRole = (role: Role | null) =>
  role === 'admin' ? '/admin' : role === 'user' ? '/workspace' : '/login';

/** Rejects external/protocol-relative URLs and `/login` loops so return redirects stay strictly internal. */
export function sanitizeReturnPath(raw?: string | null): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return null;
  const pathname = raw.split(/[?#]/)[0];
  if (pathname === '/login' || pathname === '/') return null;
  return raw;
}

/** Returns `returnTo` if the logged-in user's role is permitted to access it; otherwise their default home route. */
export function resolvePostLoginPath(role: Role | null, returnTo?: string | null): string {
  const safe = sanitizeReturnPath(returnTo);
  if (!role || !safe) return homeForRole(role);
  const pathname = safe.split(/[?#]/)[0];
  const allowedPrefix = role === 'admin' ? '/admin' : '/workspace';
  const permitted = pathname === allowedPrefix || pathname.startsWith(`${allowedPrefix}/`);
  return permitted ? safe : homeForRole(role);
}
