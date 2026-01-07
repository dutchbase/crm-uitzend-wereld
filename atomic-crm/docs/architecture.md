# Architecture Overview

## System Architecture

### High-Level Overview
The Atomic CRM customization extends the base Atomic CRM platform with candidate management, vacancy matching, and agency collaboration features.

### Technology Stack
- **Frontend:** React (Vite), TypeScript, shadcn/ui, TailwindCSS
- **Backend:** Supabase (PostgreSQL, Auth, Storage, RLS)
- **Deployment:** Vercel (frontend), Supabase Cloud (backend)
- **Automation:** n8n (workflows and integrations)

### Data Flow

```
[User Browser]
    ↓ HTTPS
[Vercel / Atomic CRM Frontend]
    ↓ Supabase JS Client
[Supabase Cloud]
    ├── Auth (Authentication)
    ├── PostgreSQL (Database)
    ├── Storage (File storage)
    └── RLS (Row Level Security)
    ↓ Webhooks
[n8n Automation]
    ├── Email (Brevo)
    ├── Matching Logic
    └── Future: AI Services
```

### Key Components

#### Frontend (Atomic CRM)
- React Admin UI
- Supabase client integration
- Custom views for candidates, vacancies, matching

#### Backend (Supabase)
- PostgreSQL database with custom schema
- Row Level Security (RLS) policies
- Authentication and authorization
- Storage for documents and attachments

#### Automation (n8n)
- Webhook handlers
- Email workflows
- Matching triggers
- Data synchronization

### Database Schema

#### Core Tables
- `candidates` - Candidate/lead information
- `companies` - Agencies and partners
- `vacancies` - Job openings
- `deals` - Commercial agreements
- `activities` - Audit trail and logging

#### Taxonomy Tables
- `branches` - Industry branches
- `professions` - Job professions
- `statuses` - Candidate/vacancy statuses
- `tags` - Flexible tagging system

#### Relationship Tables
- `candidate_branches` - Many-to-many
- `candidate_professions` - Many-to-many
- `candidate_visibility` - Sharing and redaction

### Security Model

#### Row Level Security (RLS)
All data access is controlled via Supabase RLS policies:
- **Admin:** Full access
- **Internal Recruiter:** Full candidate access, no unlocks
- **Call Agent:** Can enrich candidates, no unlocks
- **Agency User:** Redacted view only, branch-filtered
- **Read-only:** View-only access

#### Data Redaction
- Agency users see redacted candidate data by default
- Unlock requires manual approval (audit trail)
- PII (email, phone, LinkedIn) hidden in redacted view

### Deployment Architecture

#### Environments
- **Development:** Local Supabase + localhost frontend
- **Staging:** Supabase Staging + Vercel preview
- **Production:** Supabase Production + Vercel production

#### CI/CD
- GitHub Actions (future)
- Vercel automatic deployments
- Supabase migrations via CLI

## Future Enhancements
- AI-powered matching (pgvector embeddings)
- Automated workflows
- Advanced analytics
- Mobile app (future consideration)
