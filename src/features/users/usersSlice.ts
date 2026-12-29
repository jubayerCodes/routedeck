import { createEntityAdapter, createSelector, createSlice } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import { SEED_USERS } from '../../config/seedUsers';
import type { AppUser } from '../../types';
import { emailToName } from '../../utils/format';
import { hydrateDb, userLoggedIn } from '../actions';

const adapter = createEntityAdapter<AppUser, string>({ selectId: (u) => u.uid });

export const usersInitialState = adapter.getInitialState(undefined, SEED_USERS);
export type UsersState = typeof usersInitialState;

const usersSlice = createSlice({
  name: 'users',
  initialState: usersInitialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(hydrateDb, (state, { payload }) => {
        const next = payload.users as UsersState | undefined;
        return next?.ids ? next : state;
      })
      .addCase(userLoggedIn, (state, { payload }) => {
        const email = payload.email.toLowerCase();
        const existing = Object.values(state.entities).find((u) => u.email === email);
        const now = Date.now();

        if (!existing) {
          // Any account we have never seen before is a driver ('user').
          adapter.addOne(state, {
            uid: payload.uid,
            email,
            displayName: payload.displayName || emailToName(email),
            role: 'user',
            seeded: false,
            createdAt: now,
            lastLoginAt: now,
          });
          return;
        }

        if (existing.uid !== payload.uid) {
          // Seeded demo account signing in for the first time: link it to its real Firebase UID.
          const linked: AppUser = { ...existing, uid: payload.uid };
          adapter.removeOne(state, existing.uid);
          adapter.addOne(state, linked);
        }
        const target = state.entities[payload.uid];
        if (target) {
          target.lastLoginAt = now;
          if (payload.displayName) target.displayName = payload.displayName;
        }
      });
  },
});

export default usersSlice.reducer;

const selectors = adapter.getSelectors((s: RootState) => s.users);
export const selectAllUsers = selectors.selectAll;
export const selectUserById = selectors.selectById;

export const selectDrivers = createSelector(selectAllUsers, (users) =>
  users.filter((u) => u.role === 'user').sort((a, b) => a.createdAt - b.createdAt || a.email.localeCompare(b.email)),
);

export const selectDriverMap = createSelector(selectDrivers, (drivers) =>
  Object.fromEntries(drivers.map((d) => [d.uid, d])) as Record<string, AppUser>,
);
