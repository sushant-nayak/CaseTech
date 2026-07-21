export type CaseStatus = 'open' | 'in_progress' | 'completed' | 'archived';

export interface Inspection {
  id: string;
  case_id: string;
  inspector_name: string;
  notes: string;
  rating: number;
  inspection_date: string;
  created_at?: string;
  updated_at?: string;
  sync_status?: 'synced' | 'pending';
}

export interface Case {
  id: string;
  title: string;
  description: string;
  status: CaseStatus;
  client_name: string;
  created_at?: string;
  updated_at?: string;
  synced_at?: string | null;
  inspections?: Inspection[];
  sync_status?: 'synced' | 'pending';
}

export interface SyncQueueItem {
  id: string;
  entity_type: 'case' | 'inspection';
  action: 'create' | 'update';
  payload: Case | Inspection;
  queued_at: string;
}

export interface SyncResult {
  synced_at: string;
  applied_count: {
    cases: number;
    inspections: number;
  };
  server_cases: Case[];
  server_inspections: Inspection[];
}
