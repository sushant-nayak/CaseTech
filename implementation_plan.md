# Implementation Plan - CaseTech Offline-First PWA & Rails API MVP

Act as a Principal Engineer to architect, build, and locally test a production-grade MVP for **CaseTech**—an Offline-First Case & Field Inspection Management System built using React, TypeScript, IndexedDB (`idb`), Ruby on Rails (API-only), PostgreSQL with UUIDv7, AWS container infrastructure configurations, and complete test/QA tooling.

## User Review Required

> [!IMPORTANT]
> - **Environment & Runtimes**: Installing Ruby, Rails, Node.js, and PostgreSQL inside WSL2 Ubuntu to provide a Linux-native environment for Rails & Postgres execution on Windows.
> - **Local Execution**: The application will be verified locally with automated test suites (RSpec for Rails backend, Jest for React frontend) and live end-to-end multi-master offline synchronization.

## Architecture Overview

```mermaid
graph TD
    Client[React + TypeScript PWA] -->|Offline Read/Write| IDB[(IndexedDB local storage - idb)]
    Client -->|Batch Sync / UUIDv7| Rails[Rails 7 API-only Backend]
    Rails -->|Relational Data & UUIDv7| PG[(PostgreSQL Database)]
    Rails -->|Presigned URLs| S3[AWS S3 Document Storage]
    AWS[AWS Cloud Architecture] --- ECS[ECS Fargate Container Service]
    AWS --- RDS[RDS PostgreSQL Engine]
```

## Proposed Components & Changes

### 1. Backend API (Ruby on Rails API-only + PostgreSQL)
Location: `backend/`
- Rails 7 API-only application configured with PostgreSQL.
- **UUIDv7 Primary Key Generator**: Ruby module / initializer generating time-sortable UUIDv7 for all model primary keys.
- **Models & Migrations**:
  - `Case` model (`id`, `title`, `description`, `status`, `client_name`, `created_at`, `updated_at`, `synced_at`)
  - `Inspection` model (`id`, `case_id`, `inspector_name`, `notes`, `rating`, `inspection_date`, `created_at`, `updated_at`)
- **API Endpoints**:
  - `GET /api/v1/cases`, `POST /api/v1/cases`
  - `GET /api/v1/inspections`, `POST /api/v1/inspections`
  - `POST /api/v1/sync` (Batch offline sync endpoint accepting array of client-generated UUIDv7 records and returning updated sync state)
  - `GET /api/v1/health`
- **Testing & Security**:
  - RSpec setup (`spec/requests/api/v1/cases_spec.rb`, `spec/requests/api/v1/sync_spec.rb`)
  - Brakeman security static analysis setup

#### [NEW] `backend/Gemfile`
#### [NEW] `backend/config/application.rb`
#### [NEW] `backend/app/lib/uuidv7.rb`
#### [NEW] `backend/db/migrate/*_create_cases_and_inspections.rb`
#### [NEW] `backend/app/models/case.rb`
#### [NEW] `backend/app/models/inspection.rb`
#### [NEW] `backend/app/controllers/api/v1/cases_controller.rb`
#### [NEW] `backend/app/controllers/api/v1/inspections_controller.rb`
#### [NEW] `backend/app/controllers/api/v1/sync_controller.rb`
#### [NEW] `backend/spec/requests/api/v1/sync_spec.rb`

---

### 2. Frontend Client (React PWA + TypeScript + IndexedDB)
Location: `frontend/`
- React + TypeScript project with Vite build tool.
- **IndexedDB Layer (`idb`)**: Local database schema with object stores (`cases`, `inspections`, `sync_queue`).
- **UUIDv7 Generator**: Browser-side UUIDv7 utility for offline ID generation before syncing.
- **Offline Sync Engine**: Service/Hook that monitors `navigator.onLine`, queues local mutations in IndexedDB when offline, and automatically flushes batch sync payloads to `/api/v1/sync` when online.
- **UI Components**:
  - `Header`: Status indicator (Online/Offline badge, Syncing indicator, Pending Sync Queue count).
  - `CaseList`: View & create field cases offline or online.
  - `InspectionForm`: Add field inspection notes linked to a case.
  - `SyncManager`: Interactive sync queue inspector and manual force-sync trigger.
- **Testing**: Jest + React Testing Library test setup for components & IndexedDB sync service.

#### [NEW] `frontend/package.json`
#### [NEW] `frontend/src/db/indexedDb.ts`
#### [NEW] `frontend/src/utils/uuidv7.ts`
#### [NEW] `frontend/src/services/syncEngine.ts`
#### [NEW] `frontend/src/components/CaseManager.tsx`
#### [NEW] `frontend/src/components/SyncDiagnostics.tsx`
#### [NEW] `frontend/src/App.tsx`
#### [NEW] `frontend/src/__tests__/syncEngine.test.ts`

---

### 3. Infrastructure & DevOps (Docker, AWS ECS, CI/CD)
Location: `infrastructure/` & root
- `docker-compose.yml`: Local orchestrator binding Rails API, PostgreSQL, and Vite Frontend.
- `infrastructure/aws_ecs_fargate.tf`: Terraform infrastructure module defining AWS ECS Fargate task definitions, RDS PostgreSQL instance, and S3 bucket setup.
- `.eslintrc.json`, `brakeman.yml`: Quality static analysis tooling configs.

#### [NEW] `docker-compose.yml`
#### [NEW] `backend/Dockerfile`
#### [NEW] `frontend/Dockerfile`
#### [NEW] `infrastructure/terraform/main.tf`

---

## Verification Plan

### Automated Tests
1. **Backend RSpec Test Suite**:
   Run RSpec in Rails backend to verify models, UUIDv7 generation, API responses, and batch multi-master sync handling:
   ```bash
   wsl bash -c "cd /mnt/c/Users/susha/dev-proj/CaseTech/backend && bundle exec rspec"
   ```
2. **Frontend Jest Test Suite**:
   Run Jest in Frontend to test UUIDv7 client generation, IndexedDB storage schema, and sync engine logic:
   ```bash
   wsl bash -c "cd /mnt/c/Users/susha/dev-proj/CaseTech/frontend && npm test"
   ```
3. **Security Static Analysis**:
   Run Brakeman on Rails API backend to ensure zero high-confidence security vulnerabilities:
   ```bash
   wsl bash -c "cd /mnt/c/Users/susha/dev-proj/CaseTech/backend && bundle exec brakeman"
   ```

### Manual & End-to-End Local Verification
1. Spin up the full system using Docker Compose or native local services.
2. Create field cases and inspections while online to verify API & PostgreSQL persistence.
3. Simulate offline network mode, create new cases and inspections locally in IndexedDB with UUIDv7, verify they persist in local storage.
4. Re-enable network mode, trigger synchronization, and confirm batch sync successfully merges records into PostgreSQL.
