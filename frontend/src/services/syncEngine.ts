import {
  getAllLocalCases,
  getAllLocalInspections,
  getSyncQueue,
  clearAllSyncQueue,
  saveLocalCase,
  saveLocalInspection,
  enqueueSyncItem,
} from '../db/indexedDb';
import { Case, Inspection, SyncResult, SyncQueueItem } from '../types';
import { generateUUIDv7 } from '../utils/uuidv7';

export const LAST_SYNC_KEY = 'casetech_last_synced_at';

/**
 * Persists a new entity locally and queues it for batch synchronization,
 * attempting an immediate sync when the device is online. Shared by the
 * case and inspection create flows.
 */
async function createEntityOfflineFirst<T extends Case | Inspection>(
  entityType: SyncQueueItem['entity_type'],
  record: T,
  saveLocal: (record: T) => Promise<void>
): Promise<T> {
  // 1. Save locally to IndexedDB
  await saveLocal(record);

  // 2. Queue for batch sync
  const queueItem: SyncQueueItem = {
    id: generateUUIDv7(),
    entity_type: entityType,
    action: 'create',
    payload: record,
    queued_at: record.created_at ?? new Date().toISOString(),
  };
  await enqueueSyncItem(queueItem);

  // 3. Attempt immediate sync if online
  if (navigator.onLine) {
    triggerBatchSync().catch((err) => console.warn('Background sync failed:', err));
  }

  return record;
}

export async function createCaseOfflineFirst(caseData: Omit<Case, 'id'>): Promise<Case> {
  const now = new Date().toISOString();
  const newCase: Case = {
    ...caseData,
    id: generateUUIDv7(),
    created_at: now,
    updated_at: now,
    synced_at: null,
    sync_status: 'pending',
    inspections: [],
  };

  return createEntityOfflineFirst('case', newCase, saveLocalCase);
}

export async function createInspectionOfflineFirst(
  inspectionData: Omit<Inspection, 'id'>
): Promise<Inspection> {
  const now = new Date().toISOString();
  const newInspection: Inspection = {
    ...inspectionData,
    id: generateUUIDv7(),
    created_at: now,
    updated_at: now,
    sync_status: 'pending',
  };

  return createEntityOfflineFirst('inspection', newInspection, saveLocalInspection);
}

export async function triggerBatchSync(apiBaseUrl = '/api/v1'): Promise<SyncResult | null> {
  if (!navigator.onLine) {
    console.log('Device is offline. Skipping batch sync.');
    return null;
  }

  const queue = await getSyncQueue();
  const localCases = await getAllLocalCases();
  const localInspections = await getAllLocalInspections();

  // Extract pending items from queue or pending status
  const pendingCases = localCases.filter((c) => c.sync_status === 'pending');
  const pendingInspections = localInspections.filter((i) => i.sync_status === 'pending');

  if (pendingCases.length === 0 && pendingInspections.length === 0 && queue.length === 0) {
    console.log('No pending items to synchronize.');
  }

  const lastSyncedAt = localStorage.getItem(LAST_SYNC_KEY);

  const payload = {
    last_synced_at: lastSyncedAt,
    cases: pendingCases,
    inspections: pendingInspections,
  };

  try {
    const response = await fetch(`${apiBaseUrl}/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Sync HTTP error: ${response.statusText}`);
    }

    const result: SyncResult = await response.json();

    // Mark local pending cases as synced
    for (const c of pendingCases) {
      await saveLocalCase({ ...c, sync_status: 'synced', synced_at: result.synced_at });
    }
    for (const i of pendingInspections) {
      await saveLocalInspection({ ...i, sync_status: 'synced' });
    }

    // Merge server-provided cases into IndexedDB
    for (const sCase of result.server_cases) {
      await saveLocalCase({ ...sCase, sync_status: 'synced' });
    }

    // Merge server-provided inspections into IndexedDB
    for (const sInsp of result.server_inspections) {
      await saveLocalInspection({ ...sInsp, sync_status: 'synced' });
    }

    // Clear sync queue
    await clearAllSyncQueue();

    // Save timestamp
    localStorage.setItem(LAST_SYNC_KEY, result.synced_at);

    return result;
  } catch (error) {
    console.error('Batch sync failed:', error);
    throw error;
  }
}
