import { createAction } from '@reduxjs/toolkit';

/** Dispatched whenever Firebase reports a signed-in user (login, sign-up or session restore). */
export const userLoggedIn = createAction<{ uid: string; email: string; displayName?: string }>(
  'auth/userLoggedIn',
);

/** Replaces the persisted slices with a snapshot written by another tab (storage event). */
export const hydrateDb = createAction<{ users: unknown; shipments: unknown }>('db/hydrate');
