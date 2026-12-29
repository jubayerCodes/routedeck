export const STATUSES = ['Unassigned', 'Out for Delivery', 'Delivered', 'Failed'] as const;
export const PRIORITIES = ['Standard', 'Express', 'Fragile'] as const;

export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Role = 'admin' | 'user';

export interface ManifestItem {
  id: number;
  title: string;
  quantity: number;
  price: number;
  /** price * quantity (DummyJSON `total`) */
  total: number;
}

export interface Shipment {
  /** Entity id, e.g. TRK-1001 */
  trackingId: string;
  recipient: {
    userId: number;
    firstName: string;
    lastName: string;
    phone: string;
    company: string;
  };
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
  };
  items: ManifestItem[];
  /** cart.discountedTotal */
  codAmount: number;
  assignedDriverId: string | null;
  routeOrder: number | null;
  status: Status;
  priority: Priority;
  driverNote: string;
}

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: Role;
  seeded: boolean;
  createdAt: number;
  lastLoginAt: number | null;
}

/* DummyJSON payloads (only the fields we read) */
export interface DjUser {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  company: { name: string };
  address: { address: string; city: string; state: string; postalCode: string };
}

export interface DjCart {
  id: number;
  products: { id: number; title: string; price: number; quantity: number; total: number }[];
  discountedTotal: number;
}
