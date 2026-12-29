import {
  createAsyncThunk,
  createEntityAdapter,
  createSlice,
  type EntityState,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import { fetchSeedData } from '../../api/dummyjson';
import { SEED_USERS, seedUidForEmail } from '../../config/seedUsers';
import type { Priority, Shipment, Status } from '../../types';
import { hydrateDb, userLoggedIn } from '../actions';
import { buildShipments } from './mappers';

export const shipmentsAdapter = createEntityAdapter<Shipment, string>({ selectId: (s) => s.trackingId });

export type SeedStatus = 'idle' | 'loading' | 'succeeded' | 'failed';
export type ShipmentsState = EntityState<Shipment, string> & { seedStatus: SeedStatus; error: string | null };

export const shipmentsInitialState: ShipmentsState = shipmentsAdapter.getInitialState({
  seedStatus: 'idle' as SeedStatus,
  error: null as string | null,
});

/** Hydrates the store from DummyJSON, but only when it is empty. */
export const seedShipments = createAsyncThunk<Shipment[], void, { state: RootState }>(
  'shipments/seed',
  async (_, { getState }) => {
    const { users, carts } = await fetchSeedData();
    const stateUsers = Object.values(getState().users.entities);
    const driverIds = SEED_USERS.filter((u) => u.role === 'user').map(
      (seed) => stateUsers.find((u) => u?.email === seed.email)?.uid ?? seed.uid,
    );
    return buildShipments(users, carts, driverIds);
  },
  {
    condition: (_, { getState }) => {
      const { ids, seedStatus } = getState().shipments;
      return ids.length === 0 && seedStatus !== 'loading';
    },
  },
);

/** Clears shipments and seeds them again (registered users are kept). */
export const resetDemoData = createAsyncThunk<void, void, { state: RootState }>(
  'shipments/reset',
  async (_, { dispatch }) => {
    dispatch(clearShipments());
    await dispatch(seedShipments());
  },
);

/* ---------- queue helpers (operate on immer drafts) ---------- */

type Draft = ShipmentsState;

const queueOf = (state: Draft, driverId: string): Shipment[] =>
  state.ids
    .map((id) => state.entities[id])
    .filter((s): s is Shipment => !!s && s.assignedDriverId === driverId)
    .sort((a, b) => (a.routeOrder ?? 0) - (b.routeOrder ?? 0));

const renumber = (list: Shipment[]) => list.forEach((s, i) => (s.routeOrder = i));

/** Moves a shipment into `driverId`'s queue at `index` (or removes it from any queue when null). */
function placeInQueue(state: Draft, id: string, driverId: string | null, index?: number) {
  const shipment = state.entities[id];
  if (!shipment) return;
  const previousDriver = shipment.assignedDriverId;

  if (driverId === null) {
    shipment.assignedDriverId = null;
    shipment.routeOrder = null;
    shipment.status = 'Unassigned';
    shipment.driverNote = '';
    if (previousDriver) renumber(queueOf(state, previousDriver));
    return;
  }

  shipment.assignedDriverId = driverId;
  const queue = queueOf(state, driverId).filter((s) => s.trackingId !== id);
  const at = Math.max(0, Math.min(index ?? queue.length, queue.length));
  queue.splice(at, 0, shipment);
  renumber(queue);
  if (previousDriver && previousDriver !== driverId) renumber(queueOf(state, previousDriver));
}

const isLocked = (s: Shipment) => s.status === 'Delivered';

const shipmentsSlice = createSlice({
  name: 'shipments',
  initialState: shipmentsInitialState,
  reducers: {
    clearShipments: (state) => {
      shipmentsAdapter.removeAll(state);
      state.seedStatus = 'idle';
      state.error = null;
    },
    /** Admin: assign (or re-assign) a shipment to a driver's queue at a given position. */
    assignShipment: (state, { payload }: PayloadAction<{ id: string; driverId: string; index?: number }>) => {
      const s = state.entities[payload.id];
      if (!s || isLocked(s)) return;
      placeInQueue(state, payload.id, payload.driverId, payload.index);
      if (s.status === 'Unassigned' || s.status === 'Failed') s.status = 'Out for Delivery';
    },
    unassignShipment: (state, { payload }: PayloadAction<string>) => {
      const s = state.entities[payload];
      if (!s || isLocked(s)) return;
      placeInQueue(state, payload, null);
    },
    /** Driver/admin: change the position of a stop inside its driver's queue. */
    reorderRoute: (state, { payload }: PayloadAction<{ id: string; toIndex: number }>) => {
      const s = state.entities[payload.id];
      if (!s?.assignedDriverId) return;
      placeInQueue(state, payload.id, s.assignedDriverId, payload.toIndex);
    },
    markDelivered: (state, { payload }: PayloadAction<string>) => {
      const s = state.entities[payload];
      if (!s?.assignedDriverId) return;
      s.status = 'Delivered';
      s.driverNote = '';
    },
    markFailed: (state, { payload }: PayloadAction<{ id: string; note: string }>) => {
      const s = state.entities[payload.id];
      if (!s?.assignedDriverId) return;
      s.status = 'Failed';
      s.driverNote = payload.note.trim();
    },
    /** Driver: undo a Delivered/Failed mark. */
    reopenStop: (state, { payload }: PayloadAction<string>) => {
      const s = state.entities[payload];
      if (!s?.assignedDriverId) return;
      s.status = 'Out for Delivery';
      s.driverNote = '';
    },
    updatePriority: (state, { payload }: PayloadAction<{ id: string; priority: Priority }>) => {
      const s = state.entities[payload.id];
      if (s) s.priority = payload.priority;
    },
    updateStatus: (state, { payload }: PayloadAction<{ id: string; status: Status }>) => {
      const s = state.entities[payload.id];
      if (!s) return;
      if (payload.status === 'Unassigned') {
        placeInQueue(state, payload.id, null);
        return;
      }
      if (!s.assignedDriverId) return; // a shipment needs a driver for any other status
      s.status = payload.status;
      s.driverNote = payload.status === 'Failed' ? s.driverNote || 'Marked failed by dispatcher' : '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(seedShipments.pending, (state) => {
        state.seedStatus = 'loading';
        state.error = null;
      })
      .addCase(seedShipments.fulfilled, (state, { payload }) => {
        shipmentsAdapter.setAll(state, payload);
        state.seedStatus = 'succeeded';
      })
      .addCase(seedShipments.rejected, (state, action) => {
        if (action.meta.condition) return; // skipped because data already exists
        state.seedStatus = 'failed';
        state.error = action.error.message ?? 'Could not load shipments from DummyJSON';
      })
      .addCase(hydrateDb, (state, { payload }) => {
        const next = payload.shipments as ShipmentsState | undefined;
        return next?.ids ? next : state;
      })
      // Seeded demo driver logs in for the first time -> point their stops at the real Firebase UID.
      .addCase(userLoggedIn, (state, { payload }) => {
        const seedUid = seedUidForEmail(payload.email);
        if (!seedUid || seedUid === payload.uid) return;
        Object.values(state.entities).forEach((s) => {
          if (s.assignedDriverId === seedUid) s.assignedDriverId = payload.uid;
        });
      });
  },
});

export const {
  clearShipments,
  assignShipment,
  unassignShipment,
  reorderRoute,
  markDelivered,
  markFailed,
  reopenStop,
  updatePriority,
  updateStatus,
} = shipmentsSlice.actions;

export default shipmentsSlice.reducer;
