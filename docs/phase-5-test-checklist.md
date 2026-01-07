# Phase 5 Frontend Test Checklist

This document outlines the manual test cases to verify Phase 5 frontend customization is working correctly.

## Prerequisites

Before testing, ensure:
1. The atomic-crm development server is running (`npm run dev`)
2. You have test users with different roles in the `user_roles` table
3. The Supabase database has seed data for candidates, vacancies, and taxonomy

## Test Users Setup

Create test users for each role:

```sql
-- After creating users via the CRM signup flow, assign roles:

-- Admin user (full access)
INSERT INTO user_roles (user_id, role, company_id)
SELECT id, 'admin', NULL
FROM auth.users WHERE email = 'admin@test.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';

-- Internal Recruiter (full candidate access, no sales admin)
INSERT INTO user_roles (user_id, role, company_id)
SELECT id, 'internal_recruiter', NULL
FROM auth.users WHERE email = 'recruiter@test.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'internal_recruiter';

-- Call Agent (limited candidate enrichment)
INSERT INTO user_roles (user_id, role, company_id)
SELECT u.id, 'call_agent', NULL
FROM auth.users u WHERE u.email = 'agent@test.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'call_agent';

-- Agency User (redacted view, own vacancies only)
INSERT INTO user_roles (user_id, role, company_id)
SELECT u.id, 'agency_user', (SELECT id FROM crm_companies LIMIT 1)
FROM auth.users u WHERE u.email = 'agency@test.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'agency_user';

-- Read Only (view only)
INSERT INTO user_roles (user_id, role, company_id)
SELECT id, 'read_only', NULL
FROM auth.users WHERE email = 'readonly@test.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'read_only';
```

---

## Test Cases by Role

### 1. Admin Role Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Navigate to /candidates | Can view candidate list | |
| Create new candidate | Form submits successfully | |
| Edit candidate | Form saves changes | |
| Delete candidate | Candidate is archived | |
| Navigate to /vacancies | Can view vacancy list | |
| Create/Edit/Delete vacancy | All CRUD operations work | |
| Access /taxonomy | Can manage branches, professions, statuses | |
| Access /unlock-requests | Can view and approve unlock requests | |
| Access /matching | Can view matching interface | |
| Access /sales (Users) | Can manage users | |
| View full candidate details | All PII fields visible | |

### 2. Internal Recruiter Role Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Navigate to /candidates | Can view candidate list | |
| Create new candidate | Form submits successfully | |
| Edit candidate | Form saves changes | |
| Navigate to /vacancies | Can view vacancy list | |
| Create vacancy | Can create for any company | |
| Access /taxonomy | Can view but NOT create/edit/delete | |
| Access /unlock-requests | Can view and approve unlock requests | |
| Access /matching | Can view matching interface | |
| Access /sales (Users) | Should NOT be accessible | |
| View full candidate details | All PII fields visible | |

### 3. Call Agent Role Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Navigate to /candidates | Can view candidate list | |
| Create new candidate | Form submits successfully | |
| Edit candidate | Form saves changes | |
| Navigate to /vacancies | Can view vacancy list | |
| Create vacancy | Should NOT be allowed | |
| Access /taxonomy | Should only view, not edit | |
| Access /unlock-requests | Should NOT be accessible | |
| Log activity on candidate | Should work | |
| View full candidate details | All PII fields visible | |

### 4. Agency User Role Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Navigate to /candidates | Can view candidate list | |
| View candidate details | PII fields should be REDACTED (first_name/last_name visible, email/phone/linkedin/cv hidden) | |
| Create new candidate | Should NOT be allowed | |
| Navigate to /vacancies | Can view vacancy list | |
| Create vacancy | Can create, automatically assigned to their company | |
| Edit own vacancy | Form saves changes | |
| Edit other company's vacancy | Should NOT be allowed | |
| Request unlock | Button visible on candidate, submits request | |
| Access /taxonomy | Can view only | |
| Access /unlock-requests | Should NOT be accessible | |

### 5. Read Only Role Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Navigate to /candidates | Can view candidate list | |
| View candidate details | Can view (with redaction if applicable) | |
| Create candidate | Should NOT see create button | |
| Edit candidate | Should NOT see edit button | |
| Navigate to /vacancies | Can view vacancy list | |
| Create vacancy | Should NOT be allowed | |
| Log activity | Should NOT be allowed | |

---

## Feature-Specific Tests

### Navigation Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Candidates tab visible | Visible to all roles | |
| Vacancies tab visible | Visible to all roles | |
| Matching menu item | Visible to admin/internal_recruiter only | |
| Unlock Requests menu item | Visible to admin/internal_recruiter only | |
| Taxonomy menu item | Visible to admin only | |
| Users menu item | Visible to admin only | |

### Candidate List Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Search by name | Filters results correctly | |
| Filter by branch | Shows only matching candidates | |
| Filter by profession | Shows only matching candidates | |
| Filter by status | Shows only matching candidates | |
| Filter by availability | Shows only matching candidates | |
| Export to CSV | Downloads CSV with correct data | |
| Pagination | Works correctly (10/25/50/100 per page) | |
| Sort by name | Sorts correctly | |
| Sort by created date | Sorts correctly | |

### Candidate Detail Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| View branches/professions | Shows associated taxonomy | |
| Activity timeline | Shows activities for candidate | |
| Log activity button | Opens dialog (for authorized roles) | |
| Request unlock button | Visible for agency users on redacted candidates | |
| Edit button | Visible for authorized roles | |

### Vacancy Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Create vacancy form | All fields work correctly | |
| Status changes | Open/Paused/Closed/Cancelled | |
| Company assignment | Agency users auto-assigned, internal can choose | |
| View matches link | Opens matching page with vacancy pre-selected | |

### Matching Page Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Select vacancy | Loads vacancy details | |
| View candidates | Shows candidate list | |
| View candidate link | Opens candidate detail | |
| Score placeholder | Shows "--" (Phase 6 implementation) | |

### Unlock Workflow Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Agency user requests unlock | Creates visibility record | |
| Request appears in /unlock-requests | Internal user can see pending requests | |
| Approve unlock | Changes visibility to "shared" | |
| Candidate now visible to agency | Redaction removed for that company | |

### Taxonomy Management Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Add new branch | Creates and appears in lists | |
| Edit branch | Saves changes | |
| Deactivate branch | Marked inactive, still in database | |
| Add new profession | Creates and appears in lists | |
| Add new status | Creates with color and sort order | |

### Activity Timeline Tests

| Test | Expected Result | Pass/Fail |
|------|-----------------|-----------|
| Log call activity | Creates activity, appears in timeline | |
| Log email activity | Creates activity with correct icon | |
| Log note activity | Creates activity | |
| Log meeting activity | Creates activity | |
| Activity shows timestamp | Relative time format (e.g., "2 hours ago") | |

---

## RLS Verification Queries

Run these SQL queries directly in Supabase to verify RLS is working:

```sql
-- Verify candidate redaction for agency user
-- Run as agency user context:
SET LOCAL role = 'authenticated';
SET LOCAL request.jwt.claims TO '{"sub": "<agency_user_uuid>"}';
SELECT * FROM candidates_full LIMIT 5;
-- Should show redacted PII for candidates without shared visibility

-- Verify vacancy scoping for agency user
-- Agency users should only see vacancies from their company or all if internal
SELECT * FROM vacancies LIMIT 10;

-- Verify unlock request visibility
SELECT * FROM candidate_visibility 
WHERE visibility_level = 'redacted';
```

---

## Performance Checks

| Test | Threshold | Pass/Fail |
|------|-----------|-----------|
| Candidate list loads | < 2 seconds | |
| Vacancy list loads | < 2 seconds | |
| Candidate detail loads | < 1 second | |
| Activity timeline loads | < 1 second | |
| Taxonomy list loads | < 1 second | |

---

## Notes

- Test in both light and dark mode to verify styling
- Test on different screen sizes (responsive design)
- Check browser console for JavaScript errors
- Verify no sensitive data leaks in network requests

## Sign-off

| Tester | Date | Role Tested | Result |
|--------|------|-------------|--------|
| | | | |
| | | | |
