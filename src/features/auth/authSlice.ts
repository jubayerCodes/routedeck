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
export const homeForRole = (role: Role | null) => (role === 'admin' ? '/admin' : role === 'user' ? '/workspace' : '/login');
