import React, { useState } from 'react';
import { Case, Inspection, CaseStatus } from '../types';
import { createCaseOfflineFirst, createInspectionOfflineFirst } from '../services/syncEngine';
import { PlusCircle, FileText, ClipboardCheck, Star, ShieldCheck } from 'lucide-react';

interface CaseManagerProps {
  cases: Case[];
  inspections: Inspection[];
  onRefresh: () => void;
}

export const CaseManager: React.FC<CaseManagerProps> = ({ cases, inspections, onRefresh }) => {
  const [activeCaseId, setActiveCaseId] = useState<string | null>(cases[0]?.id || null);

  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newStatus, setNewStatus] = useState<CaseStatus>('open');

  const [inspectorName, setInspectorName] = useState('');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [inspectionRating, setInspectionRating] = useState(5);

  const [caseError, setCaseError] = useState<string | null>(null);
  const [inspectionError, setInspectionError] = useState<string | null>(null);

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCaseError(null);
    try {
      await createCaseOfflineFirst({
        title: newTitle,
        description: newDescription,
        client_name: newClient || 'Unspecified Client',
        status: newStatus,
      });
    } catch (err) {
      console.error('Failed to create case:', err);
      setCaseError(err instanceof Error ? err.message : 'Failed to save case. Please try again.');
      return;
    }

    setNewTitle('');
    setNewDescription('');
    setNewClient('');
    onRefresh();
  };

  const handleCreateInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCaseId || !inspectorName.trim() || !inspectionNotes.trim()) return;

    setInspectionError(null);
    try {
      await createInspectionOfflineFirst({
        case_id: activeCaseId,
        inspector_name: inspectorName,
        notes: inspectionNotes,
        rating: Number(inspectionRating),
        inspection_date: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Failed to create inspection:', err);
      setInspectionError(
        err instanceof Error ? err.message : 'Failed to save inspection. Please try again.'
      );
      return;
    }

    setInspectorName('');
    setInspectionNotes('');
    onRefresh();
  };

  const activeCaseInspections = inspections.filter((i) => i.case_id === activeCaseId);

  return (
    <div className="grid-container">
      {/* Left Column: Create Case & Case List */}
      <div>
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h3 className="card-title">
              <PlusCircle size={18} color="var(--accent-blue)" />
              New Case Entry (Offline-First)
            </h3>
          </div>

          <form onSubmit={handleCreateCase}>
            <div className="form-group">
              <label className="form-label">Case Title</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Bridge Structural Inspection"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Client Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Dept of Transit"
                  value={newClient}
                  onChange={(e) => setNewClient(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Initial Status</label>
                <select
                  className="form-select"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as CaseStatus)}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description / Scope</label>
              <textarea
                className="form-textarea"
                rows={2}
                placeholder="Enter scope details..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </div>

            {caseError && (
              <p role="alert" style={{ color: 'var(--accent-rose)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                {caseError}
              </p>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Save Case to IndexedDB (UUIDv7)
            </button>
          </form>
        </div>

        {/* Case List */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <FileText size={18} color="var(--accent-purple)" />
              Active Cases ({cases.length})
            </h3>
          </div>

          {cases.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No cases created yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {cases.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setActiveCaseId(c.id)}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    background:
                      activeCaseId === c.id ? 'var(--bg-surface-hover)' : 'rgba(10, 13, 20, 0.4)',
                    border: `1px solid ${
                      activeCaseId === c.id ? 'var(--accent-blue)' : 'var(--border-color)'
                    }`,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.3rem',
                    }}
                  >
                    <strong style={{ fontSize: '0.95rem' }}>{c.title}</strong>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        background:
                          c.sync_status === 'pending'
                            ? 'rgba(245, 158, 11, 0.15)'
                            : 'rgba(16, 185, 129, 0.15)',
                        color:
                          c.sync_status === 'pending'
                            ? 'var(--accent-amber)'
                            : 'var(--accent-emerald)',
                        fontWeight: 600,
                      }}
                    >
                      {c.sync_status === 'pending' ? 'Pending Sync' : 'Synced'}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Client: {c.client_name}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>UUIDv7:</span>
                    <span className="uuid-badge">{c.id}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Case Details & Field Inspection Log */}
      <div>
        {activeCaseId ? (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <ClipboardCheck size={18} color="var(--accent-emerald)" />
                Field Inspection Log
              </h3>
            </div>

            {/* Add Inspection Form */}
            <form onSubmit={handleCreateInspection} style={{ marginBottom: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">Inspector Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Sarah Connor"
                  value={inspectorName}
                  onChange={(e) => setInspectorName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Safety Rating (1 - 5)</label>
                <select
                  className="form-select"
                  value={inspectionRating}
                  onChange={(e) => setInspectionRating(Number(e.target.value))}
                >
                  <option value={5}>5 - Excellent / Compliant</option>
                  <option value={4}>4 - Good / Minor Observations</option>
                  <option value={3}>3 - Fair / Maintenance Needed</option>
                  <option value={2}>2 - Poor / Action Required</option>
                  <option value={1}>1 - Critical Defect</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Inspection Notes & Audit Trail</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="Enter detailed field observation notes..."
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  required
                />
              </div>

              {inspectionError && (
                <p role="alert" style={{ color: 'var(--accent-rose)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                  {inspectionError}
                </p>
              )}

              <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>
                Log Inspection (Offline Queue)
              </button>
            </form>

            {/* Inspections List */}
            <h4
              style={{
                fontSize: '0.9rem',
                color: 'var(--text-secondary)',
                marginBottom: '0.75rem',
              }}
            >
              Logged Inspections ({activeCaseInspections.length})
            </h4>

            {activeCaseInspections.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                No inspections logged for this case yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {activeCaseInspections.map((i) => (
                  <div
                    key={i.id}
                    style={{
                      padding: '0.85rem',
                      background: 'rgba(10, 13, 20, 0.6)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.3rem',
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{i.inspector_name}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--accent-amber)' }}>
                        <Star size={14} fill="var(--accent-amber)" />
                        <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{i.rating}/5</span>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                      {i.notes}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <ShieldCheck size={12} color="var(--accent-cyan)" />
                      <span className="uuid-badge">{i.id}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
            <p style={{ color: 'var(--text-muted)' }}>Select or create a case to manage inspections.</p>
          </div>
        )}
      </div>
    </div>
  );
};
