import Dexie, { type Table } from 'dexie';
import type { StateStorage } from 'zustand/middleware';

/**
 * Local IndexedDB database. Application records are stored as one persisted
 * snapshot per store key. Data never leaves this device in the current build.
 */
class ParvahDB extends Dexie {
  kv!: Table<{ key: string; value: string }, string>;
  constructor() {
    super('parvah');
    this.version(1).stores({ kv: 'key' });
  }
}

export const db = new ParvahDB();

export const indexedDbStorage: StateStorage = {
  getItem: async (key) => (await db.kv.get(key))?.value ?? null,
  setItem: async (key, value) => {
    await db.kv.put({ key, value });
  },
  removeItem: async (key) => {
    await db.kv.delete(key);
  },
};
