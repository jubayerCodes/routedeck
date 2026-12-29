import type { AppUser } from '../types';

/**
 * Demo accounts. They must also exist in Firebase Authentication (Email/Password).
 * The `uid` here is a placeholder: on the account's first login it is swapped for the
 * real Firebase UID (see `userLoggedIn` handling in usersSlice / shipmentsSlice).
 */
export const DEMO_PASSWORD = import.meta.env.VITE_DEMO_PASSWORD ?? 'Demo@123';

const base = { seeded: true, createdAt: 0, lastLoginAt: null } as const;

export const SEED_USERS: AppUser[] = [
  { ...base, uid: 'seed-admin', email: 'admin@dispatch.demo', displayName: 'Dispatch Manager', role: 'admin' },
  { ...base, uid: 'seed-driver-1', email: 'driver@dispatch.demo', displayName: 'Driver One', role: 'user' },
  { ...base, uid: 'seed-driver-2', email: 'driver2@dispatch.demo', displayName: 'Driver Two', role: 'user' },
];

export const SEED_DRIVER_IDS = SEED_USERS.filter((u) => u.role === 'user').map((u) => u.uid);

export const seedUidForEmail = (email: string): string | undefined =>
  SEED_USERS.find((u) => u.email === email.toLowerCase())?.uid;

export const DEMO_ACCOUNTS = [
  { label: 'Fill Admin', email: 'admin@dispatch.demo' },
  { label: 'Fill Driver 1', email: 'driver@dispatch.demo' },
  { label: 'Fill Driver 2', email: 'driver2@dispatch.demo' },
];
