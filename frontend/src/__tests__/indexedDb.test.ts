import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import type { Case, Inspection, SyncQueueItem } from '../types';

// Reset the module (and its cached dbPromise) plus the underlying IndexedDB
// backing store before every test so each case starts from a clean database.
let db: typeof import('../db/indexedDb');

beforeEach(async () => {
  (globalThis as unknown as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
  jest.resetModules();
  db = await import('../db/indexedDb');
});

function makeCase(overrides: Partial<Case> = {}): Case {
  return {
    id: 'case-1',
    title: 'Roof Survey',
    description: 'desc',
    status: 'open',
    client_name: 'Acme',
    updated_at: '2024-01-01T00:00:00.000Z',
    sync_status: 'pending',
    ...overrides,
  };
}

function makeInspection(overrides: Partial<Inspection> = {}): Inspection {
  return {
    id: 'insp-1',
    case_id: 'case-1',
    inspector_name: 'Ada',
    notes: 'ok',
    rating: 4,
    inspection_date: '2024-01-01T00:00:00.000Z',
    sync_status: 'pending',
    ...overrides,
  };
}

describe('indexedDb data layer', () => {
  describe('getDB', () => {
    it('returns the same cached promise across calls', () => {
      expect(db.getDB()).toBe(db.getDB());
    });

    it('creates the cases, inspections and sync_queue object stores', async () => {
      const handle = await db.getDB();
      expect(Array.from(handle.objectStoreNames).sort()).toEqual([
        'cases',
        'inspections',
        'sync_queue',
      ]);
    });
  });

  describe('cases', () => {
    it('saves and retrieves all local cases', async () => {
      await db.saveLocalCase(makeCase({ id: 'a' }));
      await db.saveLocalCase(makeCase({ id: 'b' }));

      const all = await db.getAllLocalCases();
      expect(all.map((c) => c.id).sort()).toEqual(['a', 'b']);
    });

    it('upserts a case sharing the same id', async () => {
      await db.saveLocalCase(makeCase({ id: 'a', title: 'First' }));
      await db.saveLocalCase(makeCase({ id: 'a', title: 'Second' }));

      const all = await db.getAllLocalCases();
      expect(all).toHaveLength(1);
      expect(all[0].title).toBe('Second');
    });
  });

  describe('inspections', () => {
    it('saves and retrieves all local inspections', async () => {
      await db.saveLocalInspection(makeInspection({ id: 'i1' }));
      await db.saveLocalInspection(makeInspection({ id: 'i2', case_id: 'case-2' }));

      const all = await db.getAllLocalInspections();
      expect(all).toHaveLength(2);
    });

    it('retrieves inspections for a specific case via the by-case index', async () => {
      await db.saveLocalInspection(makeInspection({ id: 'i1', case_id: 'case-1' }));
      await db.saveLocalInspection(makeInspection({ id: 'i2', case_id: 'case-2' }));

      const forCase1 = await db.getLocalInspectionsForCase('case-1');
      expect(forCase1.map((i) => i.id)).toEqual(['i1']);
    });
  });

  describe('sync queue', () => {
    const queueItem = (id: string): SyncQueueItem => ({
      id,
      entity_type: 'case',
      action: 'create',
      payload: makeCase({ id }),
      queued_at: '2024-01-01T00:00:00.000Z',
    });

    it('enqueues and reads back queued items', async () => {
      await db.enqueueSyncItem(queueItem('q1'));
      await db.enqueueSyncItem(queueItem('q2'));

      const queue = await db.getSyncQueue();
      expect(queue.map((q) => q.id).sort()).toEqual(['q1', 'q2']);
    });

    it('clears a single queue item by id', async () => {
      await db.enqueueSyncItem(queueItem('q1'));
      await db.enqueueSyncItem(queueItem('q2'));

      await db.clearSyncQueueItem('q1');

      const queue = await db.getSyncQueue();
      expect(queue.map((q) => q.id)).toEqual(['q2']);
    });

    it('clears the entire queue', async () => {
      await db.enqueueSyncItem(queueItem('q1'));
      await db.enqueueSyncItem(queueItem('q2'));

      await db.clearAllSyncQueue();

      expect(await db.getSyncQueue()).toEqual([]);
    });
  });
});
