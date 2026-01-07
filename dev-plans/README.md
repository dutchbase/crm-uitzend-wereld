# Development Plans - Atomic CRM Customization

## Overview

This directory contains detailed, step-by-step development plans for building and deploying the customized Atomic CRM platform for Internet Nederland.

## Development Phases

### Foundation & Infrastructure
1. **[Phase 1: Foundation & Setup](phase-1-foundation-setup.md)** (2 weeks)
   - Local development environment
   - Supabase project configuration
   - Baseline Vercel deployment
   - Development tooling

### Data Layer
2. **[Phase 2: Database Schema Extensions](phase-2-database-schema.md)** (1 week)
   - Custom tables (candidates, vacancies, companies)
   - Taxonomy tables (branches, professions, statuses)
   - Relationships and indexes
   - Database views

3. **[Phase 3: Row Level Security](phase-3-row-level-security.md)** (1 week)
   - User roles definition
   - RLS policies for all tables
   - Redaction logic
   - Security testing

4. **[Phase 4: Data Migration](phase-4-data-migration.md)** (1 week)
   - Source data analysis
   - Data transformation
   - Migration execution
   - Validation and rollback

### Application Layer
5. **Phase 5: Frontend Customization** (3 weeks)
   - Candidate list and detail views
   - Vacancy management
   - Matching UI
   - Activity logging

6. **Phase 6: Matching Logic** (1 week)
   - Rule-based matching algorithm
   - Matching API/function
   - Integration with frontend

### Integration & Compliance
7. **Phase 7: n8n Integration** (1 week)
   - Webhook configuration
   - n8n workflows
   - API integration
   - Testing

8. **Phase 8: AVG/GDPR Compliance** (1 week)
   - Soft delete implementation
   - Data export functionality
   - Right to be forgotten
   - Audit trail

### Quality & Deployment
9. **Phase 9: Testing & QA** (1 week)
   - Unit testing
   - Integration testing
   - User acceptance testing
   - Security testing

10. **Phase 10: Deployment & Documentation** (1 week)
    - Production deployment
    - Monitoring setup
    - User documentation
    - Technical documentation

## Total Timeline

**Base Estimate:** 13 weeks (3 months)  
**With Buffer:** 15-16 weeks (4 months)

## How to Use These Plans

Each phase plan includes:

- **Objectives:** What this phase aims to accomplish
- **Success Criteria:** How to know when the phase is complete
- **Step-by-Step Instructions:** Detailed implementation steps
- **Code Examples:** Ready-to-use scripts and migrations
- **Validation:** How to test each step
- **Troubleshooting:** Common issues and solutions
- **Deliverables Checklist:** Concrete outputs required

### Working Through a Phase

1. Read the entire phase plan first
2. Ensure prerequisites are met
3. Follow steps sequentially
4. Test after each major step
5. Check off deliverables as completed
6. Move to next phase only when all criteria met

## Key Decisions Documented

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Hosting** | Vercel | Zero server management, perfect for React SPA |
| **Deal Management** | Extend Atomic CRM sales table | Minimal schema changes, leverage existing UI |
| **Contact Linkage** | Keep candidates separate | Cleaner separation, simpler RLS |
| **Email Provider** | Direct SMTP (Brevo fallback) | More control, direct integration |
| **Matching Frequency** | On-demand + cron jobs | Flexible, prevents performance issues |
| **Unlock Workflow** | Manual approval only (MVP) | Clear audit trail, security first |

## Dependencies Between Phases

```
Phase 1 (Foundation)
    ↓
Phase 2 (Schema) → Phase 3 (RLS) → Phase 4 (Migration)
    ↓                   ↓
Phase 5 (Frontend) ← ───┘
    ↓
Phase 6 (Matching) ───┐
    ↓                 ↓
Phase 7 (n8n) ────────┤
    ↓                 ↓
Phase 8 (AVG) ────────┤
    ↓                 ↓
Phase 9 (Testing) ← ──┘
    ↓
Phase 10 (Deployment)
```

**Parallel Work Opportunities:**
- Phases 5 & 6 can run in parallel after Phase 3
- Phases 7 & 8 can run in parallel
- Documentation can be written incrementally

## Critical Paths

**Must Complete Before Frontend Development:**
1. Phase 1 (Foundation)
2. Phase 2 (Schema)
3. Phase 3 (RLS)

**Must Complete Before Production:**
1. All phases 1-9
2. Security audit (part of Phase 9)
3. User acceptance testing (part of Phase 9)

## Getting Started

**First Steps:**

1. Review the master plan in [.cursor/plans/](../.cursor/plans/)
2. Start with [Phase 1: Foundation & Setup](phase-1-foundation-setup.md)
3. Set up weekly review meetings
4. Document any deviations from plan

**Required Access:**
- Supabase account (EU region)
- Vercel account
- GitHub repository access
- n8n instance access
- Existing data source access

## Support & Questions

**When Stuck:**
1. Check troubleshooting section in relevant phase plan
2. Review Atomic CRM documentation: https://marmelab.com/atomic-crm/doc/
3. Check Supabase documentation: https://supabase.com/docs
4. Document issue for team review

**Tracking Progress:**
- Use GitHub Issues or project management tool
- Update phase deliverables checklist
- Note any technical debt created
- Document decisions made during development

## Version History

- **v1.0** (2026-01-01): Initial development plans created
- All open questions resolved
- Ready for Phase 1 execution

---

**Ready to start? Begin with [Phase 1: Foundation & Setup](phase-1-foundation-setup.md)**
