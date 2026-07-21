import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Case, Inspection, SyncQueueItem } from '../types';

interface CaseTechDB extends DBSchema {
  cases: {
    key: string;
    value: Case;
    indexes: { 'by-updated': string; 'by-sync-status': string };
  };
  inspections: {
    key: string;
    value: Inspection;
    indexes: { 'by-case': string; 'by-sync-status': string };
  };
  sync_queue: {
    key: string;
    value: SyncQueueItem;
    indexes: { 'by-queued': string };
  };
}

const DB_NAME = 'casetech_pwa_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<CaseTechDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<CaseTechDB>> {
  if (!dbPromise) {
    dbPromise = openDB<CaseTechDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Cases store
        if (!db.objectStoreNames.contains('cases')) {
          const caseStore = db.createObjectStore('cases', { keyPath: 'id' });
          caseStore.createIndex('by-updated', 'updated_at');
          caseStore.createIndex('by-sync-status', 'sync_status');
        }

        // Inspections store
        if (!db.objectStoreNames.contains('inspections')) {
          const inspStore = db.createObjectStore('inspections', { keyPath: 'id' });
          inspStore.createIndex('by-case', 'case_id');
          inspStore.createIndex('by-sync-status', 'sync_status');
        }

        // Sync Queue store
        if (!db.objectStoreNames.contains('sync_queue')) {
          const queueStore = db.createObjectStore('sync_queue', { keyPath: 'id' });
          queueStore.createIndex('by-queued', 'queued_at');
        }
      },
    });
  }
  return dbPromise;
}

// Local CRUD Helpers
export async function saveLocalCase(caseData: Case): Promise<void> {
  const db = await getDB();
  await db.put('cases', caseData);
}

export async function getAllLocalCases(): Promise<Case[]> {
  const db = await getDB();
  return db.getAll('cases');
}

export async function saveLocalInspection(inspectionData: Inspection): Promise<void> {
  const db = await getDB();
  await db.put('inspections', inspectionData);
}

export async function getLocalInspectionsForCase(caseId: string): Promise<Inspection[]> {
  const db = await getDB();
  return db.getAllFromIndex('inspections', 'by-case', caseId);
}

export async function getAllLocalInspections(): Promise<Inspection[]> {
  const db = await getDB();
  return db.getAll('inspections');
}

// Sync Queue Helpers
export async function enqueueSyncItem(item: SyncQueueItem): Promise<void> {
  const db = await getDB();
  await db.put('sync_queue', item);
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB();
  return db.getAll('sync_queue');
}

export async function clearSyncQueueItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('sync_queue', id);
}

export async function clearAllSyncQueue(): Promise<void> {
  const db = await getDB();
  await db.clear('sync_queue');
}
