import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import type { Shipment } from '../../types';
import { shipmentsAdapter } from './shipmentsSlice';

const base = shipmentsAdapter.getSelectors((s: RootState) => s.shipments);

export const selectAllShipments = base.selectAll;
export const selectShipmentById = base.selectById;
export const selectSeedStatus = (s: RootState) => s.shipments.seedStatus;
export const selectSeedError = (s: RootState) => s.shipments.error;

export const selectUnassigned = createSelector(selectAllShipments, (all) =>
  all.filter((s) => s.status === 'Unassigned' && !s.assignedDriverId),
);

/** A driver's stops sorted by route order (memoized per driverId). */
export const selectDriverRoute = createSelector(
  [selectAllShipments, (_: RootState, driverId: string | null | undefined) => driverId],
  (all, driverId) =>
    driverId
      ? all.filter((s) => s.assignedDriverId === driverId).sort((a, b) => (a.routeOrder ?? 0) - (b.routeOrder ?? 0))
      : [],
);

export interface RouteKpis {
  assigned: number;
  completed: number;
  remainingCod: number;
}

export const selectDriverKpis = createSelector([selectDriverRoute], (route): RouteKpis => ({
  assigned: route.length,
  completed: route.filter((s) => s.status === 'Delivered').length,
  // COD still to be collected = stops that are out for delivery
  remainingCod: route.filter((s) => s.status === 'Out for Delivery').reduce((sum, s) => sum + s.codAmount, 0),
}));

/** Real-time count of remaining ('Out for Delivery') deliveries per driverId. */
export const selectRemainingByDriver = createSelector(selectAllShipments, (all) => {
  const counts: Record<string, number> = {};
  for (const s of all) {
    if (s.assignedDriverId && s.status === 'Out for Delivery') {
      counts[s.assignedDriverId] = (counts[s.assignedDriverId] ?? 0) + 1;
    }
  }
  return counts;
});

export const selectCityOptions = createSelector(selectAllShipments, (all) =>
  [...new Set(all.map((s) => s.address.city))].sort((a, b) => a.localeCompare(b)),
);

/** Matching primary keys (`trackingId[]`) for the active search & filters — stays memoized across page turns. */
export const selectFilteredShipmentIds = createSelector(
  [
    (s: RootState) => s.shipments.ids,
    (s: RootState) => s.shipments.entities,
    (s: RootState) => s.filters.search,
    (s: RootState) => s.filters.status,
    (s: RootState) => s.filters.priority,
    (s: RootState) => s.filters.city,
  ],
  (ids, entities, search, status, priority, city) => {
    const q = search.trim().toLowerCase();
    return ids.filter((id) => {
      const s = entities[id];
      if (!s) return false;
      if (status.length && !status.includes(s.status)) return false;
      if (priority.length && !priority.includes(s.priority)) return false;
      if (city.length && !city.includes(s.address.city)) return false;
      if (!q) return true;
      const name = `${s.recipient.firstName} ${s.recipient.lastName}`.toLowerCase();
      return s.trackingId.toLowerCase().includes(q) || name.includes(q);
    });
  },
);

/**
 * Paginated query over the normalized Redux mock database (`LIMIT pageSize OFFSET page * pageSize`).
 * Hydrates and returns ONLY the rows needed for the requested page plus `total`.
 */
export const selectPaginatedShipments = createSelector(
  [
    selectFilteredShipmentIds,
    (s: RootState) => s.shipments.entities,
    (s: RootState) => s.filters.page,
    (s: RootState) => s.filters.pageSize,
  ],
  (matchingIds, entities, rawPage, pageSize) => {
    const total = matchingIds.length;
    const maxPage = Math.max(0, Math.ceil(total / pageSize) - 1);
    const page = Math.min(rawPage, maxPage);
    const start = page * pageSize;
    const end = Math.min(start + pageSize, total);
    const rows: Shipment[] = [];
    for (let i = start; i < end; i++) {
      const item = entities[matchingIds[i]];
      if (item) rows.push(item);
    }
    return { rows, total, page, pageSize };
  },
);
