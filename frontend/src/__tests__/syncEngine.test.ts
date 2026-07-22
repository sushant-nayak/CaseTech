import {
  createCaseOfflineFirst,
  createInspectionOfflineFirst,
  triggerBatchSync,
} from '../services/syncEngine';
import * as dbModule from '../db/indexedDb';
import { isValidUUIDv7 } from '../utils/uuidv7';
import type { Case, Inspection, SyncResult } from '../types';

jest.mock('../db/indexedDb');

const db = dbModule as jest.Mocked<typeof dbModule>;

const LAST_SYNC_KEY = 'casetech_last_synced_at';

// Minimal in-memory localStorage for the node test environment.
class MemoryStorage {
  private store: Record<string, string> = {};
  getItem(key: string): string | null {
    return key in this.store ? this.store[key] : null;
  }
  setItem(key: string, value: string): void {
    this.store[key] = value;
  }
  clear(): void {
    this.store = {};
  }
}

function setOnline(online: boolean): void {
  Object.defineProperty(global, 'navigator', {
    value: { onLine: online },
    configurable: true,
    writable: true,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (global as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  setOnline(true);
  // Default no pending data unless a test overrides it.
  db.getSyncQueue.mockResolvedValue([]);
  db.getAllLocalCases.mockResolvedValue([]);
  db.getAllLocalInspections.mockResolvedValue([]);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('createCaseOfflineFirst', () => {
  it('assigns a UUIDv7 id, persists locally and enqueues a sync item', async () => {
    setOnline(false); // avoid firing background sync
    const result = await createCaseOfflineFirst({
      title: 'Roof Survey',
      description: 'desc',
      status: 'open',
      client_name: 'Acme',
    } as Omit<Case, 'id'>);

    expect(isValidUUIDv7(result.id)).toBe(true);
    expect(result.sync_status).toBe('pending');
    expect(result.synced_at).toBeNull();
    expect(result.created_at).toBe(result.updated_at);

    expect(db.saveLocalCase).toHaveBeenCalledWith(result);
    const queued = db.enqueueSyncItem.mock.calls[0][0];
    expect(queued.entity_type).toBe('case');
    expect(queued.action).toBe('create');
    expect(queued.payload).toEqual(result);
  });

  it('does not trigger a background sync while offline', async () => {
    setOnline(false);
    global.fetch = jest.fn();
    await createCaseOfflineFirst({
      title: 'T',
      description: '',
      status: 'open',
      client_name: '',
    } as Omit<Case, 'id'>);

    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('createInspectionOfflineFirst', () => {
  it('assigns a UUIDv7 id, persists locally and enqueues a sync item', async () => {
    setOnline(false);
    const result = await createInspectionOfflineFirst({
      case_id: 'case-1',
      inspector_name: 'Ada',
      notes: 'ok',
      rating: 4,
      inspection_date: '2024-01-01T00:00:00.000Z',
    } as Omit<Inspection, 'id'>);

    expect(isValidUUIDv7(result.id)).toBe(true);
    expect(result.sync_status).toBe('pending');
    expect(db.saveLocalInspection).toHaveBeenCalledWith(result);
    const queued = db.enqueueSyncItem.mock.calls[0][0];
    expect(queued.entity_type).toBe('inspection');
  });
});

describe('triggerBatchSync', () => {
  it('returns null and skips the request when offline', async () => {
    setOnline(false);
    global.fetch = jest.fn();

    const result = await triggerBatchSync();

    expect(result).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('posts pending items, merges the server delta and clears the queue', async () => {
    const pendingCase: Case = {
      id: 'case-1',
      title: 'Pending',
      description: '',
      status: 'open',
      client_name: 'Acme',
      sync_status: 'pending',
    };
    const pendingInspection: Inspection = {
      id: 'insp-1',
      case_id: 'case-1',
      inspector_name: 'Ada',
      notes: 'ok',
      rating: 4,
      inspection_date: '2024-01-01T00:00:00.000Z',
      sync_status: 'pending',
    };
    const serverCase: Case = { ...pendingCase, id: 'server-case', title: 'From server' };
    const serverInspection: Inspection = { ...pendingInspection, id: 'server-insp' };

    db.getAllLocalCases.mockResolvedValue([
      pendingCase,
      { ...pendingCase, id: 'already-synced', sync_status: 'synced' },
    ]);
    db.getAllLocalInspections.mockResolvedValue([pendingInspection]);

    const syncResult: SyncResult = {
      synced_at: '2024-02-02T00:00:00.000Z',
      applied_count: { cases: 1, inspections: 1 },
      server_cases: [serverCase],
      server_inspections: [serverInspection],
    };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => syncResult,
    });

    localStorage.setItem(LAST_SYNC_KEY, '2024-01-01T00:00:00.000Z');

    const result = await triggerBatchSync('/api/v1');

    // Only pending items are sent to the server.
    const [url, options] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('/api/v1/sync');
    const body = JSON.parse((options as RequestInit).body as string);
    expect(body.last_synced_at).toBe('2024-01-01T00:00:00.000Z');
    expect(body.cases.map((c: Case) => c.id)).toEqual(['case-1']);
    expect(body.inspections.map((i: Inspection) => i.id)).toEqual(['insp-1']);

    // Local pending items are marked synced.
    expect(db.saveLocalCase).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'case-1', sync_status: 'synced', synced_at: syncResult.synced_at })
    );
    expect(db.saveLocalInspection).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'insp-1', sync_status: 'synced' })
    );
    // Server delta merged in.
    expect(db.saveLocalCase).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'server-case', sync_status: 'synced' })
    );
    expect(db.saveLocalInspection).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'server-insp', sync_status: 'synced' })
    );

    expect(db.clearAllSyncQueue).toHaveBeenCalled();
    expect(localStorage.getItem(LAST_SYNC_KEY)).toBe(syncResult.synced_at);
    expect(result).toEqual(syncResult);
  });

  it('throws and does not clear the queue on a non-ok HTTP response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, statusText: 'Server Error' });

    await expect(triggerBatchSync()).rejects.toThrow('Sync HTTP error: Server Error');
    expect(db.clearAllSyncQueue).not.toHaveBeenCalled();
  });
});
