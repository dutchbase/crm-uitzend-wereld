# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed
- Candidate branch and profession selections not saving on create
  - Fixed `create` method in data provider to preserve `meta` object from `beforeCreate` and attach it to response
  - Updated `afterCreate` callback to read `meta` from response object (`response.meta` or `response.data._meta`) instead of relying on `params.meta`
  - Ensures branch_ids and profession_ids are properly passed to junction table sync logic
  - Matches the pattern already working in the `update` flow for consistency
- Infinite recursion error when saving candidate branch/profession selections
  - Fixed RLS policies on `candidate_branches` and `candidate_professions` tables
  - Removed circular dependencies: agency SELECT policies no longer query `candidates` table
  - Split ALL policies into separate SELECT, INSERT, UPDATE, DELETE policies
  - DELETE policies now use simple `is_internal_user()` check without recursive queries
  - Prevents "infinite recursion detected in policy" errors during DELETE operations
  - Resolves duplicate key constraint violations that occurred when DELETE failed

### Added
- Phase 3: Row Level Security (RLS) Implementation completed
  - Created `user_roles` table for role-based access control
    - Supports 5 roles: `admin`, `internal_recruiter`, `call_agent`, `agency_user`, `read_only`
    - Links users to companies for agency access control
    - Includes indexes and triggers for performance
  - Implemented 52 RLS policies across 13 tables:
    - `user_roles`: 3 policies (admin management, user self-view, recruiter view-all)
    - `candidates`: 8 policies (role-based access with redaction support)
    - `crm_companies`: 5 policies (admin full access, agency own-company only)
    - `vacancies`: 6 policies (internal full access, agency own-vacancies)
    - `branches`, `professions`, `candidate_statuses`: 9 policies (read-all, admin-write)
    - Junction tables (`candidate_branches`, `candidate_professions`, `candidate_tags`, `candidate_status_history`): 13 policies
    - `candidate_visibility`: 3 policies (unlock workflow)
    - `crm_activities`: 5 policies (entity-based visibility)
  - Created 6 helper functions for RLS:
    - `get_user_role()` - Returns current user's role
    - `get_user_company()` - Returns current user's company ID
    - `is_admin()` - Checks if user is admin
    - `is_internal_user()` - Checks if admin or internal_recruiter
    - `is_internal_or_call_agent()` - Checks if internal or call_agent
    - `get_candidate_with_redaction(uuid)` - Returns candidate with automatic redaction for agency users
  - Redaction logic for agency users:
    - Redacts: first_name, last_name, email, phone, location_city, linkedin_url, cv_url, source, notes
    - Always visible: country, region, availability, rate_indication, branches, professions
    - Full data access after unlock approval workflow
  - Unlock workflow:
    - Agency users can request unlocks (creates visibility record)
    - Admin/internal_recruiter approves (updates visibility_level to 'shared')
    - Agency users see full candidate data after unlock
  - Security documentation:
    - `docs/security-model.md` - Complete security model with role capabilities, redaction rules, and testing checklist
    - `docs/rls-validation-queries.sql` - Test queries for validating policies per role
  - Applied 12 migrations to dev environment:
    - `user_roles_infrastructure` - Table and helper functions
    - `rls_user_roles_policies` through `rls_activities_policies` - All RLS policies
    - `redaction_helper_function` - Redaction function
    - `fix_function_search_paths` - Security hardening
    - `fix_update_timestamp_search_path` - Fixed pre-existing function warning
  - All helper functions use `SET search_path = public` for security
  - Ready for test user creation and validation

- Phase 2: Database Schema Extensions completed
  - Created migration file: `20260102150139_custom_schema_initial.sql`
  - New tables implemented:
    - `candidates` - Job seekers with soft delete and full-text search
    - `crm_companies` - Recruitment agencies and partners
    - `vacancies` - Job postings from agencies
    - `branches` - Industry sector taxonomy
    - `professions` - Job role taxonomy
    - `candidate_statuses` - Status workflow taxonomy
    - `candidate_branches` - Many-to-many junction
    - `candidate_professions` - Many-to-many with experience data
    - `candidate_tags` - Many-to-many (uses existing tags table)
    - `candidate_status_history` - Status change timeline
    - `candidate_visibility` - Redaction and sharing control
    - `crm_activities` - Polymorphic activity tracking
  - Extended Atomic CRM `deals` table with custom fields:
    - order_number, hourly_rate, hours_per_week
    - start_date, end_date, invoice_reference, payment_status
  - Created database views:
    - `candidates_redacted` - Anonymized data for agencies
    - `candidates_with_status` - Candidates with current status
    - `candidates_full` - Complete profile with relationships
  - All tables have RLS enabled (policies in Phase 3)
  - Comprehensive indexes including GIN and full-text search
  - Seed data file (`supabase/seed.sql`) with:
    - 10 industry branches
    - 10 job professions
    - 10 candidate status workflow stages
    - 3 test recruitment agencies
    - 5 sample candidates with complete relationships
    - 8 candidate tags
    - All relationships properly linked (branches, professions, status history)
  - Complete schema documentation:
    - `docs/database-schema.md` - Complete table definitions, relationships, indexes, and patterns
    - `docs/er-diagram.md` - Visual ER diagrams with Mermaid including data flow and status workflows
  - Seed data successfully executed on cloud Supabase project (project ID: zxzkvljacwvialjqwbph)

- Phase 1: Foundation & Setup completed
  - Local development environment configured and tested
  - Git repository setup with proper branching strategy (main, develop, feature branches)
  - Upstream remote configured to original Atomic CRM repository
  - Three Supabase projects created (dev, staging, production)
  - Vercel staging deployment configured and deployed
  - Complete documentation structure created:
    - Development setup guide (`docs/development-setup.md`)
    - Supabase setup guide (`docs/supabase-setup.md`)
    - Deployment guide (`docs/deployment.md`)
    - Git workflow guide (`docs/git-workflow.md`)
    - Architecture overview (`docs/architecture.md`)
    - Development checklist (`docs/development-checklist.md`)
  - Code quality tools verified (ESLint, Prettier, TypeScript strict mode, Vitest)
  - All validation tests passing (lint, typecheck, unit tests)

### Changed
- Updated project structure to support multi-environment deployment
- Configured `.gitignore` to exclude environment-specific files (`.env.staging`, `.env.production`)
- Enhanced `package.json` with environment-specific build scripts
- Fixed seed data SQL to use `WHERE NOT EXISTS` pattern for tables without unique constraints:
  - `crm_companies` table inserts
  - `candidates` table inserts
  - `tags` table inserts (compatible with existing Atomic CRM schema)
  - `candidate_status_history` inserts to prevent duplicate initial statuses
- Updated `update_updated_at_column()` function to use `SET search_path = public` for security compliance
- Improved RLS policy structure for junction tables:
  - Replaced ALL policies with operation-specific policies (SELECT, INSERT, UPDATE, DELETE)
  - Simplified agency SELECT policies to avoid recursive queries
  - Enhanced policy maintainability and performance

### Security
- Environment variables properly excluded from version control
- Supabase service role keys documented as sensitive (never committed)
- Row Level Security (RLS) enabled on all custom tables (13 tables)
- All RLS helper functions hardened with explicit `search_path` setting
- Candidate data redaction enforced at database level for agency users
- Role-based access control prevents unauthorized data access
- Unlock workflow requires admin/internal_recruiter approval before sharing candidate data

## [0.1.0] - 2026-01-02

### Added
- Initial fork of Atomic CRM from marmelab/atomic-crm
- Base Atomic CRM functionality:
  - Contact management
  - Deal pipeline (Kanban board)
  - Activity tracking and notes
  - Email capture via CC
  - Import/export functionality
  - Authentication via Supabase
  - Customizable UI components

---

## Types of Changes

- **Added** for new features
- **Changed** for changes in existing functionality
- **Deprecated** for soon-to-be removed features
- **Removed** for now removed features
- **Fixed** for any bug fixes
- **Security** for vulnerability fixes
