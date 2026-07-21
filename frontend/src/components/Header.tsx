import React from 'react';
import { Wifi, WifiOff, RefreshCw, Layers } from 'lucide-react';

interface HeaderProps {
  isOnline: boolean;
  pendingSyncCount: number;
  isSyncing: boolean;
  onManualSync: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isOnline,
  pendingSyncCount,
  isSyncing,
  onManualSync,
}) => {
  return (
    <header className="header">
      <div className="brand">
        <div className="brand-icon">
          <Layers size={22} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="brand-title">CaseTech PWA</span>
            <span className="brand-badge">UUIDv7 + Rails API</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Offline-First Field Inspection Management
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div className={`status-pill ${isOnline ? 'status-online' : 'status-offline'}`}>
          <span className="status-dot" />
          {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span>{isOnline ? 'Online (Connected)' : 'Offline (Local-First)'}</span>
        </div>

        {pendingSyncCount > 0 && (
          <div
            style={{
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--accent-amber)',
              background: 'rgba(245, 158, 11, 0.1)',
              padding: '0.35rem 0.75rem',
              borderRadius: '999px',
              border: '1px solid rgba(245, 158, 11, 0.25)',
            }}
          >
            {pendingSyncCount} pending sync
          </div>
        )}

        <button
          className="btn btn-secondary"
          onClick={onManualSync}
          disabled={!isOnline || isSyncing}
          style={{ opacity: !isOnline || isSyncing ? 0.6 : 1 }}
        >
          <RefreshCw size={14} className={isSyncing ? 'spin' : ''} />
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </button>
      </div>
    </header>
  );
};
