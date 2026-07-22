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
    }
  };

  const handleSync = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    try {
      await triggerBatchSync();
      await loadLocalData();
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearQueue = async () => {
    await clearAllSyncQueue();
    await loadLocalData();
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
