import type { Store } from '@reduxjs/toolkit';
import { hydrateDb } from '../features/actions';

const KEY = 'routedeck-db-v1';

interface Snapshot {
  users: unknown;
  shipments: { seedStatus?: string; error?: string | null } & Record<string, unknown>;
}

/** Read the persisted "database" (users + shipments). Returns undefined when empty/corrupt. */
export function loadPersisted(): { users: any; shipments: any } | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return undefined;
    return sanitize(JSON.parse(raw) as Snapshot);
  } catch {
    return undefined;
  }
}

function sanitize(snap: Snapshot) {
  if (!snap?.users || !snap?.shipments) return undefined;
  // A reload mid-fetch must not leave the app stuck in "loading".
  const status = snap.shipments.seedStatus === 'loading' ? 'idle' : snap.shipments.seedStatus;
  return { users: snap.users, shipments: { ...snap.shipments, seedStatus: status, error: null } };
}

/** localStorage acts as the database: write on change, and live-sync other tabs via `storage` events. */
export function setupPersistence(store: Store<{ users: unknown; shipments: unknown }>) {
  let last = localStorage.getItem(KEY);
  let timer: number | undefined;

  const write = () => {
    const { users, shipments } = store.getState();
    const json = JSON.stringify({ users, shipments });
    if (json === last) return;
    last = json;
    try {
      localStorage.setItem(KEY, json);
    } catch {
      /* quota exceeded / private mode: keep working in memory */
    }
  };

  store.subscribe(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(write, 80);
  });

  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue || e.newValue === last) return;
    last = e.newValue;
    try {
      const snap = sanitize(JSON.parse(e.newValue) as Snapshot);
      if (snap) store.dispatch(hydrateDb(snap));
    } catch {
      /* ignore */
    }
  });

  window.addEventListener('beforeunload', () => {
    window.clearTimeout(timer);
    write();
  });
}
