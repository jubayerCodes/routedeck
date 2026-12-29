import type { DjCart, DjUser, Priority, Shipment } from '../../types';

const PRIORITY_CYCLE: Priority[] = ['Standard', 'Express', 'Standard', 'Fragile', 'Standard'];

/**
 * Pure mapper: merges DummyJSON users + carts (matched 1-to-1 by position) into shipments.
 * Users without a matching cart are left out (25 users vs 20 carts).
 *
 * `driverIds` are pre-assigned a few stops so every seeded workspace has data on first load:
 *   driver 1 -> shipments 1..3 (the first one already delivered), driver 2 -> shipments 4..5
 */
export function buildShipments(users: DjUser[], carts: DjCart[], driverIds: string[]): Shipment[] {
  const count = Math.min(users.length, carts.length);
  const preset: { driver: number; status: Shipment['status'] }[] = [
    { driver: 0, status: 'Delivered' },
    { driver: 0, status: 'Out for Delivery' },
    { driver: 0, status: 'Out for Delivery' },
    { driver: 1, status: 'Out for Delivery' },
    { driver: 1, status: 'Out for Delivery' },
  ];
  const nextOrder: Record<string, number> = {};

  return Array.from({ length: count }, (_, i) => {
    const user = users[i];
    const cart = carts[i];
    const plan = preset[i];
    const driverId = plan ? (driverIds[plan.driver] ?? null) : null;
    const routeOrder = driverId ? (nextOrder[driverId] = (nextOrder[driverId] ?? -1) + 1) : null;

    return {
      trackingId: `TRK-${1001 + i}`,
      recipient: {
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        company: user.company?.name ?? '',
      },
      address: {
        street: user.address.address,
        city: user.address.city,
        state: user.address.state,
        postalCode: user.address.postalCode,
      },
      items: cart.products.map((p) => ({
        id: p.id,
        title: p.title,
        quantity: p.quantity,
        price: p.price,
        total: p.total,
      })),
      codAmount: cart.discountedTotal,
      assignedDriverId: driverId,
      routeOrder,
      status: driverId && plan ? plan.status : 'Unassigned',
      priority: PRIORITY_CYCLE[i % PRIORITY_CYCLE.length],
      driverNote: '',
    } satisfies Shipment;
  });
}
