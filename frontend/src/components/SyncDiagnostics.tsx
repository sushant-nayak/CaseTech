import React from 'react';
import { SyncQueueItem } from '../types';
import { Database, HardDrive, RefreshCw, Trash2, CheckCircle2 } from 'lucide-react';

interface SyncDiagnosticsProps {
  queue: SyncQueueItem[];
  lastSyncedAt: string | null;
  onTriggerSync: () => void;
  onClearQueue: () => void;
}

export const SyncDiagnostics: React.FC<SyncDiagnosticsProps> = ({
  queue,
  lastSyncedAt,
  onTriggerSync,
  onClearQueue,
}) => {
  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">
          <Database size={18} color="var(--accent-cyan)" />
          Sync Diagnostics & IndexedDB Inspector
        </h3>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={onClearQueue} style={{ fontSize: '0.8rem' }}>
            <Trash2 size={14} color="var(--accent-rose)" />
            Clear Local Queue
          </button>
          <button className="btn btn-primary" onClick={onTriggerSync} style={{ fontSize: '0.8rem' }}>
            <RefreshCw size={14} />
            Force Batch Sync
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
        <div
          style={{
            background: 'rgba(10, 13, 20, 0.6)',
            padding: '1rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
            LOCAL STORAGE TYPE
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <HardDrive size={16} /> IndexedDB (idb v8)
          </div>
        </div>

        <div
          style={{
            background: 'rgba(10, 13, 20, 0.6)',
            padding: '1rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
            PENDING QUEUE SIZE
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: queue.length > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)' }}>
            {queue.length} items queued
          </div>
        </div>

        <div
          style={{
            background: 'rgba(10, 13, 20, 0.6)',
            padding: '1rem',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
            LAST SYNCED TIMESTAMP
          </div>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString() : 'Never Synced'}
          </div>
        </div>
      </div>

      <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
        Pending Sync Queue Payload (UUIDv7 Batch)
      </h4>

      {queue.length === 0 ? (
        <div
          style={{
            padding: '1.5rem',
            textAlign: 'center',
            background: 'rgba(16, 185, 129, 0.05)',
            border: '1px dashed rgba(16, 185, 129, 0.25)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--accent-emerald)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <CheckCircle2 size={18} />
          All local mutations are synchronized with PostgreSQL!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {queue.map((item) => (
            <div key={item.id} className="queue-item">
              <div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '0.15rem 0.4rem',
                    borderRadius: '4px',
                    background: 'rgba(59, 130, 246, 0.15)',
                    color: 'var(--accent-blue)',
                    marginRight: '0.5rem',
                  }}
                >
                  {item.entity_type} ({item.action})
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                  {(item.payload as any).title || (item.payload as any).inspector_name}
                </span>
              </div>
              <span className="uuid-badge">{item.payload.id}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
