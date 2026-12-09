import type { QueueItem } from '../types';

/**
 * Sync seam. The store keeps an outbound queue of records created while offline.
 * When connectivity returns, the queue is pushed through `syncService`.
 *
 * LIMITATION (current build): there is no server. The device-local adapter
 * accepts every item, which makes it visible to the other workspaces on this
 * same device. Replace with an HTTP adapter that returns the ids the server
 * actually accepted.
 */
export interface SyncService {
  readonly target: 'device' | 'server';
  push(items: QueueItem[]): Promise<{ accepted: string[] }>;
}

export const deviceSyncService: SyncService = {
  target: 'device',
  async push(items) {
    await new Promise((r) => setTimeout(r, 600));
    return { accepted: items.map((i) => i.id) };
  },
};

export const syncService: SyncService = deviceSyncService;
