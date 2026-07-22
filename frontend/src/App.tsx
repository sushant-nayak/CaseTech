import React, { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { CaseManager } from './components/CaseManager';
import { SyncDiagnostics } from './components/SyncDiagnostics';
import { Case, Inspection, SyncQueueItem } from './types';
import {
  getAllLocalCases,
  getAllLocalInspections,
  getSyncQueue,
  clearAllSyncQueue,
} from './db/indexedDb';
import { triggerBatchSync, LAST_SYNC_KEY } from './services/syncEngine';

export const App: React.FC = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [cases, setCases] = useState<Case[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [queue, setQueue] = useState<SyncQueueItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<'cases' | 'diagnostics'>('cases');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const lastSyncedAt = localStorage.getItem(LAST_SYNC_KEY);

  const loadLocalData = async () => {
    try {
      const loadedCases = await getAllLocalCases();
      const loadedInspections = await getAllLocalInspections();
      const loadedQueue = await getSyncQueue();

      setCases(loadedCases);
      setInspections(loadedInspections);
      setQueue(loadedQueue);
    } catch (err) {
      console.error('Error loading IndexedDB data:', err);
      setErrorMessage(
        err instanceof Error
          ? `Failed to load local data: ${err.message}`
          : 'Failed to load local data from IndexedDB.'
      );
    }
  };

  const handleSync = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    setErrorMessage(null);
    try {
      await triggerBatchSync();
      await loadLocalData();
    } catch (err) {
      console.error('Sync failed:', err);
      setErrorMessage(
        err instanceof Error ? `Sync failed: ${err.message}` : 'Sync failed. Please try again.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearQueue = async () => {
    setErrorMessage(null);
    try {
      await clearAllSyncQueue();
      await loadLocalData();
    } catch (err) {
      console.error('Failed to clear sync queue:', err);
      setErrorMessage(
        err instanceof Error
          ? `Failed to clear sync queue: ${err.message}`
          : 'Failed to clear the local sync queue.'
      );
    }
  };

  useEffect(() => {
    loadLocalData();

    const handleOnline = () => {
      setIsOnline(true);
      handleSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const pendingCount = cases.filter((c) => c.sync_status === 'pending').length +
    inspections.filter((i) => i.sync_status === 'pending').length;

  return (
    <div className="app-container">
      <Header
        isOnline={isOnline}
        pendingSyncCount={pendingCount}
        isSyncing={isSyncing}
        onManualSync={handleSync}
      />

      <nav className="nav-tabs">
        <button
          className={`tab-btn ${activeTab === 'cases' ? 'active' : ''}`}
          onClick={() => setActiveTab('cases')}
        >
          Case & Inspection Log
        </button>
        <button
          className={`tab-btn ${activeTab === 'diagnostics' ? 'active' : ''}`}
          onClick={() => setActiveTab('diagnostics')}
        >
          Sync Diagnostics ({queue.length})
        </button>
      </nav>

      {errorMessage && (
        <div
          role="alert"
          style={{
            margin: '1rem 0',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(244, 63, 94, 0.1)',
            border: '1px solid var(--accent-rose)',
            color: 'var(--accent-rose)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <span style={{ fontSize: '0.85rem' }}>{errorMessage}</span>
          <button
            className="btn btn-secondary"
            style={{ fontSize: '0.75rem' }}
            onClick={() => setErrorMessage(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <main>
        {activeTab === 'cases' ? (
          <CaseManager cases={cases} inspections={inspections} onRefresh={loadLocalData} />
        ) : (
          <SyncDiagnostics
            queue={queue}
            lastSyncedAt={lastSyncedAt}
            onTriggerSync={handleSync}
            onClearQueue={handleClearQueue}
          />
        )}
      </main>
    </div>
  );
};

export default App;
