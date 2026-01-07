# Atomic CRM Customization Documentation

## Overview
Custom CRM platform for Internet Nederland based on Atomic CRM.

## Documentation Index

### Setup & Configuration
- [Development Setup](./development-setup.md) - Local development environment
- [Supabase Setup](./supabase-setup.md) - Supabase project configuration
- [Deployment](./deployment.md) - Staging and production deployment
- [Prerequisites](./prerequisites.md) - Required tools and versions
- [Setup Instructions](./setup-instructions.md) - Step-by-step setup guide

### Development
- [Git Workflow](./git-workflow.md) - Branching strategy and workflow
- [Development Checklist](./development-checklist.md) - Pre-commit and pre-merge checklist
- [Architecture](./architecture.md) - System architecture overview

### Database
- [Database Schema](./database-schema.md) - Complete schema documentation with table definitions, relationships, and patterns
- [ER Diagram](./er-diagram.md) - Visual entity relationship diagrams with data flow and workflow visualizations
- [Security Model](./security-model.md) - Row Level Security (RLS) policies, user roles, and redaction logic

### Features
- [Candidate Branch and Profession Feature](./candidate-branch-profession-feature.md) - Branch and profession selection functionality, data flow, and troubleshooting

### Project History
- [Changelog](./changelog.md) - Project changelog and version history

## Quick Links
- [Phase 1 Plan](../dev-plans/phase-1-foundation-setup.md) - Foundation setup phase
- [Phase 2 Plan](../dev-plans/phase-2-database-schema.md) - Database schema extensions phase
- [Phase 3 Plan](../dev-plans/phase-3-row-level-security.md) - Row Level Security policies phase
- [Project Requirements](../prd.md) - Product requirements document

## Recent Updates

### January 2026 - Bug Fixes
- Fixed candidate branch and profession selections not saving on create
  - Resolved issue where new candidates' branch/profession selections were not persisted
  - Updated data provider to properly pass meta data through create lifecycle
- Fixed infinite recursion error in RLS policies
  - Resolved "infinite recursion detected in policy" errors when saving candidate selections
  - Restructured RLS policies on junction tables to eliminate circular dependencies
  - Split ALL policies into operation-specific policies for better maintainability
- Added comprehensive documentation for candidate branch/profession feature
  - Complete feature documentation with architecture, data flow, and troubleshooting guide
  - See [Candidate Branch and Profession Feature](./candidate-branch-profession-feature.md)

### Phase 3 Complete (January 2026)
- Row Level Security (RLS) policies implemented across all custom tables
- User role system with 5 roles: admin, internal_recruiter, call_agent, agency_user, read_only
- Candidate redaction logic for agency users (automatic data masking)
- Unlock workflow for sharing candidate data with agencies
- 52 RLS policies protecting 13 tables
- 6 helper functions for role-based access control
- Complete security documentation and validation queries
- Ready for Phase 4: Data Migration

### Phase 2 Complete (January 2026)
- Database schema extensions implemented with 12 new tables
- Seed data available for development and testing
- Complete schema documentation with ER diagrams
