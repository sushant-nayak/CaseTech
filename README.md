# CaseTech PWA — Offline-First Field Inspection Management

[![Rails Version](https://img.shields.io/badge/Rails-7.1-red.svg)](https://rubyonrails.org/)
[![React Version](https://img.shields.io/badge/React-18.2-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![UUIDv7](https://img.shields.io/badge/Primary_Keys-UUIDv7-purple.svg)](https://datatracker.ietf.org/doc/html/draft-ietf-uuidrev-rfc4122bis)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**CaseTech** is a state-of-the-art Progressive Web Application (PWA) designed for field inspectors, auditors, and engineers operating in environments with intermittent or zero network connectivity. Powered by **client-side UUIDv7 key generation**, an **IndexedDB offline database**, and a **Ruby on Rails 7 API backend with PostgreSQL**, CaseTech ensures seamless offline data entry and robust batch synchronization.

---

## 📸 Interface Preview

![CaseTech PWA Dashboard](./docs/app_preview.png)

---

## ✨ Key Features

- ⚡ **Offline-First Architecture**: Inspect, create, and audit cases completely offline. All changes are instantly persisted to IndexedDB and queued for sync.
- 🆔 **RFC-Compliant UUIDv7 Primary Keys**: Generates time-sortable 128-bit identifiers (`019f863b-...`) on both client and server, preventing ID collisions during concurrent offline entry.
- 🔄 **Bidirectional Batch Synchronization**: Automatically detects network state (`Online`/`Offline`) and performs delta synchronization (`/api/v1/sync`) with transaction safety.
- 📊 **Real-time Sync Diagnostics**: Integrated diagnostic panel for monitoring local IndexedDB state, pending sync queues, and server delta timestamps.
- 🎨 **Modern Dark UI**: Built with React, Lucide Icons, and custom CSS design system featuring smooth transitions and clear status indicators.
- 🧪 **Comprehensive Test Coverage**: Tested via **RSpec** for Rails request endpoints and **Jest** for frontend UUIDv7 generators.

---

## 🛠️ Technology Stack

| Domain | Technology | Description |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite | Fast, typed single-page progressive web application |
| **Local Storage** | IndexedDB (`idb`) | Browser-native transactional key-value store |
| **Backend** | Ruby on Rails 7.1 (API mode) | Enterprise REST API server |
| **Database** | PostgreSQL 15+ | Relational storage with native UUID support |
| **Server** | Puma 6 | High-performance multi-threaded web server |
| **Containerization**| Docker & Docker Compose | Multi-container development & production deployment |
| **IaC** | Terraform | Infrastructure as Code configuration for cloud deployment |

---

## 🚀 Quick Start & Local Setup

### Prerequisites

- **Ruby** `>= 3.0.0`
- **Node.js** `>= 18.0.0` & `npm`
- **PostgreSQL** `>= 15` (or Docker)

---

### Option A: Running with Docker Compose

To launch the full stack (PostgreSQL + Rails API + React Frontend) using Docker:

```bash
docker-compose up --build
```

Access the application at:
- **Frontend App**: `http://localhost:5173`
- **Backend API**: `http://localhost:3000`

---

### Option B: Local Manual Setup

#### 1. Backend Setup (Ruby on Rails)

```bash
cd backend

# Install dependencies
bundle install

# Prepare database (creates DB, runs migrations, populates seeds)
bundle exec rake db:prepare
bundle exec rake db:seed

# Start the Rails Puma server
bundle exec puma -C config/puma.rb
```

#### 2. Frontend Setup (React + Vite)

```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🧪 Testing

### Backend Unit & Request Tests (RSpec)

```bash
cd backend
bundle exec rspec
```

### Frontend Unit Tests (Jest)

```bash
cd frontend
npm test
```

---

## 📡 API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/v1/cases` | `GET` | Fetch all active cases (includes nested inspections) |
| `/api/v1/cases` | `POST` | Create a new case (accepts client UUIDv7 or generates server UUIDv7) |
| `/api/v1/sync` | `POST` | Process batch offline sync payload and return server delta updates |
| `/api/v1/health` | `GET` | API health check status |

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
