# Security Model Documentation

## Overview

All access control is enforced via PostgreSQL Row Level Security (RLS) at the database level. This ensures that security cannot be bypassed by frontend code.

**Implementation Date:** January 2026  
**Phase:** 3 of 10  
**Status:** Active in Development

---

## User Roles

The system uses a `user_roles` table to assign roles to authenticated users. Each user has exactly one role.

| Role               | Description                                     | Company Link |
| ------------------ | ----------------------------------------------- | ------------ |
| `admin`            | Full system access, can manage users and roles  | None         |
| `internal_recruiter` | Internet Nederland recruiters                 | None         |
| `call_agent`       | Telephone enrichment team                       | None         |
| `agency_user`      | External recruitment agency staff               | Required     |
| `read_only`        | Observers, reporting                            | Optional     |

---

## Role Capabilities

### Admin
- Full access to all tables and operations
- Can manage user roles
- Can manage taxonomy (branches, professions, statuses)
- Can unlock candidates for agencies
- Can delete activities and candidates

### Internal Recruiter
- Full access to candidates (view, create, update)
- Can unlock candidates for agencies
- Can view all companies and vacancies
- Cannot directly hard-delete data (soft delete only)

### Call Agent
- Can view all candidates
- Can update candidates (data enrichment)
- Can create activities (call logs, notes)
- Can insert status history
- Cannot unlock candidates
- Cannot delete data

### Agency User
- Can view only candidates in their company's allowed branches
- Sees redacted candidate data by default
- Can view full data after unlock approval
- Can create/manage their own vacancies
- Can view their own company profile only
- Can request candidate unlocks

### Read-only
- View-only access to permitted data
- If internal (no company): sees all candidates
- If agency (has company): sees only permitted candidates
- Cannot create/update/delete anything

---

## Redaction Logic

When agency users view candidates that have not been unlocked, the following fields are redacted:

| Field           | Redacted Value           |
| --------------- | ------------------------ |
| first_name      | `*** REDACTED ***`       |
| last_name       | First initial + `***`    |
| email           | NULL                     |
| phone           | NULL                     |
| location_city   | NULL                     |
| linkedin_url    | NULL                     |
| cv_url          | NULL                     |
| source          | NULL                     |
| notes           | NULL                     |

**Visible Fields (always shown):**
- Country and region
- Availability
- Rate indication
- Branches and professions
- Status history

Use the `get_candidate_with_redaction(candidate_uuid)` function to retrieve candidate data with automatic redaction applied.

---

## Unlock Workflow

1. Agency user sees candidate in their allowed branches (redacted)
2. Agency user requests unlock (creates visibility record with `visibility_level = 'redacted'`)
3. Admin or Internal Recruiter reviews and approves
4. Internal user updates visibility to `visibility_level = 'shared'`
5. Agency user can now see full candidate data

---

## RLS Policies Summary

### Candidates Table (10 policies)
- Admin: full access
- Internal Recruiter: view/insert/update all
- Call Agent: view/update only
- Agency User: view permitted (branch-based or shared)
- Read-only: view permitted

### CRM Companies Table (5 policies)
- Admin: full access
- Internal Recruiter/Call Agent: view all
- Agency User: view/update own company only

### Vacancies Table (6 policies)
- Internal users: full access
- Call Agent: view only
- Agency User: full access to own vacancies

### Taxonomy Tables (branches, professions, statuses)
- All authenticated: view active items
- Admin: full management

### Junction Tables (branches, professions, tags, status_history)
- Internal users: full access
- Agency users: view only for permitted candidates

### Activities Table (5 policies)
- Internal/Call Agent: view/create all
- Agency User: view for permitted entities
- Users: update own activities
- Admin: delete activities

### User Roles Table (3 policies)
- Admin: full access
- Users: view own role
- Internal Recruiter: view all roles

---

## Helper Functions

| Function | Returns | Purpose |
| -------- | ------- | ------- |
| `get_user_role()` | TEXT | Returns current user's role |
| `get_user_company()` | UUID | Returns current user's company ID |
| `is_admin()` | BOOLEAN | Checks if current user is admin |
| `is_internal_user()` | BOOLEAN | Checks if admin or internal_recruiter |
| `is_internal_or_call_agent()` | BOOLEAN | Checks if admin, recruiter, or call agent |
| `get_candidate_with_redaction(uuid)` | TABLE | Returns candidate with redaction applied |

---

## Security Considerations

### What RLS Protects
- All data access is filtered at the database level
- Even if frontend sends malicious queries, RLS blocks unauthorized access
- Service role key bypasses RLS (keep it server-side only)

### Known Limitations
- SECURITY DEFINER views (from Phase 2) may bypass RLS - review and fix
- Redaction function must be used explicitly for agency reads

### Audit Trail
- `candidate_visibility` table tracks unlock history
- `crm_activities` table logs all user actions
- `candidate_status_history` tracks status changes with `changed_by`

---

## Testing Checklist

### Test as Admin
- [ ] Can view all candidates
- [ ] Can create/update/delete candidates
- [ ] Can manage companies
- [ ] Can manage taxonomy
- [ ] Can assign user roles

### Test as Internal Recruiter
- [ ] Can view all candidates
- [ ] Can create/update candidates
- [ ] Can unlock candidates for agencies
- [ ] Cannot hard-delete candidates

### Test as Call Agent
- [ ] Can view all candidates
- [ ] Can update candidates (enrichment)
- [ ] Can create activities
- [ ] Cannot delete anything
- [ ] Cannot unlock candidates

### Test as Agency User
- [ ] Can view only permitted candidates (in allowed branches)
- [ ] Sees redacted data for non-unlocked candidates
- [ ] Can view full data for unlocked candidates
- [ ] Can create/manage own vacancies
- [ ] Cannot view other agencies' data

### Test as Read-only
- [ ] Can view permitted data
- [ ] Cannot create/update/delete anything

---

## Rollback Procedure

If RLS policies cause issues, run the following to temporarily disable:

```sql
-- EMERGENCY: Disable RLS on affected table
ALTER TABLE candidates DISABLE ROW LEVEL SECURITY;

-- Re-enable after fixing policies
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
```

**Note:** Disabling RLS exposes all data. Use only for emergency fixes.

---

## Migration History

Phase 3 RLS migrations (applied to dev):

1. `user_roles_infrastructure` - Creates user_roles table and helper functions
2. `rls_user_roles_policies` - Policies for user_roles table
3. `rls_candidates_policies` - Policies for candidates table
4. `rls_candidate_visibility_policies` - Policies for visibility/unlock
5. `rls_crm_companies_policies` - Policies for companies
6. `rls_vacancies_policies` - Policies for vacancies
7. `rls_taxonomy_policies` - Policies for branches, professions, statuses
8. `rls_junction_tables_policies` - Policies for junction tables
9. `rls_activities_policies` - Policies for activities
10. `redaction_helper_function` - Redaction function
11. `fix_function_search_paths` - Security hardening

---

## Next Steps

1. Create test users for each role in Supabase Auth
2. Assign roles via `user_roles` table
3. Run validation queries per role
4. Promote to staging after validation complete
