import type { DjCart, DjUser } from '../types';

const BASE = 'https://dummyjson.com';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`DummyJSON ${path} failed (${res.status})`);
  return res.json() as Promise<T>;
}

export async function fetchSeedData(): Promise<{ users: DjUser[]; carts: DjCart[] }> {
  const [users, carts] = await Promise.all([
    getJson<{ users: DjUser[] }>('/users?limit=25'),
    getJson<{ carts: DjCart[] }>('/carts?limit=20'),
  ]);
  return { users: users.users, carts: carts.carts };
}
