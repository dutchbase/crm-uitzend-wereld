# Phase 3: Row Level Security (RLS) Policies

**Duration:** 1 week  
**Prerequisites:** Phase 2 complete (all tables created)  
**Dependencies:** Phase 2 (schema must exist)

## Objectives

1. Define user roles in Supabase Auth
2. Implement RLS policies for all custom tables
3. Create role-based access control for candidates
4. Implement redaction logic for agency users
5. Test all policies with different user roles
6. Document security model

## Success Criteria

- [ ] All five roles defined and documented
- [ ] RLS enabled on all custom tables
- [ ] Admin role has full access to all tables
- [ ] Internal Recruiter can manage candidates and unlock
- [ ] Call Agent can enrich candidates but not unlock
- [ ] Agency User sees only permitted candidates (redacted by default)
- [ ] Read-only role has view-only access
- [ ] All policies tested with test users
- [ ] Security documentation complete

---

## Overview of Row Level Security

**What is RLS?**
PostgreSQL Row Level Security allows you to control which rows users can see/modify at the database level. This is enforced by PostgreSQL, not just the frontend.

**Why use RLS?**
- Security enforced at data layer (frontend can't bypass)
- Centralized access control logic
- Prevents data leakage
- Scalable and performant

**Supabase Auth Integration:**
Supabase provides `auth.uid()` and `auth.jwt()` functions to access current user in RLS policies.

---

## Step 3.1: Define User Roles Strategy

### Role Definitions

| Role               | Description                                     | Key Permissions                          |
| ------------------ | ----------------------------------------------- | ---------------------------------------- |
| Admin              | Full system access                              | All operations on all tables             |
| Internal Recruiter | Internet Nederland recruiters                   | Manage candidates, unlock for agencies   |
| Call Agent         | Telephone enrichment team                       | View/update candidates, log activities   |
| Agency User        | External recruitment agency staff               | View permitted candidates (redacted)     |
| Read-only          | Observers, reporting                            | Read-only access to permitted data       |

### Role Storage Strategy

**Option 1: Custom user_roles table** (Recommended)
```sql
CREATE TABLE user_roles (
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    company_id UUID REFERENCES crm_companies(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id)
);
```

**Option 2: Supabase Auth metadata**
Store role in `auth.users.raw_app_meta_data` or `raw_user_meta_data`.

**Decision:** Use custom `user_roles` table for flexibility and company linkage.

---

## Step 3.2: Create User Roles Infrastructure

Create migration: `supabase migration new user_roles_and_rls`

```sql
-- =============================================
-- USER ROLES INFRASTRUCTURE
-- =============================================

-- User roles table
CREATE TABLE IF NOT EXISTS user_roles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'internal_recruiter', 'call_agent', 'agency_user', 'read_only')),
    company_id UUID REFERENCES crm_companies(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_user_roles_role ON user_roles(role);
CREATE INDEX idx_user_roles_company ON user_roles(company_id);

CREATE TRIGGER update_user_roles_updated_at BEFORE UPDATE ON user_roles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Helper function: Get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT role FROM user_roles WHERE user_id = auth.uid();
$$;

-- Helper function: Get current user's company
CREATE OR REPLACE FUNCTION get_user_company()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT company_id FROM user_roles WHERE user_id = auth.uid();
$$;

-- Helper function: Check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM user_roles 
        WHERE user_id = auth.uid() AND role = 'admin'
    );
$$;

-- Helper function: Check if user is internal (admin or recruiter)
CREATE OR REPLACE FUNCTION is_internal_user()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM user_roles 
        WHERE user_id = auth.uid() 
        AND role IN ('admin', 'internal_recruiter')
    );
$$;
```

**Validation:**
```sql
-- Test: Create test user role (replace with real user ID)
INSERT INTO user_roles (user_id, role, company_id)
VALUES ('[test-user-id]', 'admin', NULL);

-- Test helper functions
SELECT get_user_role(); -- Should return role of current user
SELECT is_admin(); -- Should return true/false
```

---

## Step 3.3: Enable RLS on All Tables

Add to migration file:

```sql
-- =============================================
-- ENABLE ROW LEVEL SECURITY
-- =============================================

-- Enable RLS on all custom tables
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE professions ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_professions ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_visibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Note: Tags table might be from Atomic CRM, enable if needed
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
```

**Important:** Once RLS is enabled, all access is denied by default. You must create policies to allow access.

---

## Step 3.4: Candidates Table RLS Policies

Add to migration file:

```sql
-- =============================================
-- CANDIDATES TABLE RLS POLICIES
-- =============================================

-- Policy: Admins can do everything
CREATE POLICY "Admins full access to candidates"
ON candidates
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Policy: Internal recruiters can view/manage all candidates
CREATE POLICY "Internal recruiters can view all candidates"
ON candidates
FOR SELECT
TO authenticated
USING (
    is_internal_user()
    AND deleted_at IS NULL
);

CREATE POLICY "Internal recruiters can insert candidates"
ON candidates
FOR INSERT
TO authenticated
WITH CHECK (is_internal_user());

CREATE POLICY "Internal recruiters can update candidates"
ON candidates
FOR UPDATE
TO authenticated
USING (is_internal_user())
WITH CHECK (is_internal_user());

-- Internal recruiters can soft delete (set deleted_at)
CREATE POLICY "Internal recruiters can soft delete candidates"
ON candidates
FOR UPDATE
TO authenticated
USING (
    is_internal_user()
    AND deleted_at IS NULL
)
WITH CHECK (is_internal_user());

-- Policy: Call agents can view and update (but not delete)
CREATE POLICY "Call agents can view candidates"
ON candidates
FOR SELECT
TO authenticated
USING (
    get_user_role() = 'call_agent'
    AND deleted_at IS NULL
);

CREATE POLICY "Call agents can update candidates"
ON candidates
FOR UPDATE
TO authenticated
USING (
    get_user_role() = 'call_agent'
    AND deleted_at IS NULL
)
WITH CHECK (
    get_user_role() = 'call_agent'
);

-- Policy: Agency users can view permitted candidates only
-- Permitted = in their allowed branches OR explicitly shared
CREATE POLICY "Agency users can view permitted candidates"
ON candidates
FOR SELECT
TO authenticated
USING (
    get_user_role() = 'agency_user'
    AND deleted_at IS NULL
    AND (
        -- Candidate in agency's allowed branches
        EXISTS (
            SELECT 1 FROM candidate_branches cb
            JOIN crm_companies cc ON cc.id = get_user_company()
            WHERE cb.candidate_id = candidates.id
            AND cb.branch_id = ANY(cc.allowed_branches)
        )
        OR
        -- OR explicitly shared with agency
        EXISTS (
            SELECT 1 FROM candidate_visibility cv
            WHERE cv.candidate_id = candidates.id
            AND cv.company_id = get_user_company()
            AND cv.visibility_level = 'shared'
        )
    )
);

-- Policy: Read-only users can view based on their company permissions
CREATE POLICY "Read-only users can view permitted candidates"
ON candidates
FOR SELECT
TO authenticated
USING (
    get_user_role() = 'read_only'
    AND deleted_at IS NULL
    AND (
        -- Internal read-only: see all
        get_user_company() IS NULL
        OR
        -- Agency read-only: see permitted only
        EXISTS (
            SELECT 1 FROM candidate_branches cb
            JOIN crm_companies cc ON cc.id = get_user_company()
            WHERE cb.candidate_id = candidates.id
            AND cb.branch_id = ANY(cc.allowed_branches)
        )
    )
);
```

**Validation:**
```sql
-- Test as different users
-- Set session role: SET LOCAL role = 'authenticated';
-- Set user ID: SET LOCAL request.jwt.claim.sub = '[user-id]';

-- Or test via Supabase client with different user tokens
```

---

## Step 3.5: Candidate Visibility Table RLS

Add to migration file:

```sql
-- =============================================
-- CANDIDATE_VISIBILITY TABLE RLS
-- =============================================

-- Policy: Admins and internal recruiters can manage visibility
CREATE POLICY "Internal users can manage visibility"
ON candidate_visibility
FOR ALL
TO authenticated
USING (is_internal_user())
WITH CHECK (is_internal_user());

-- Policy: Agency users can view their visibility records
CREATE POLICY "Agency users can view their visibility records"
ON candidate_visibility
FOR SELECT
TO authenticated
USING (
    get_user_role() = 'agency_user'
    AND company_id = get_user_company()
);

-- Policy: Agency users can request unlocks (insert with redacted)
CREATE POLICY "Agency users can request candidate unlocks"
ON candidate_visibility
FOR INSERT
TO authenticated
WITH CHECK (
    get_user_role() = 'agency_user'
    AND company_id = get_user_company()
    AND visibility_level = 'redacted' -- Can only request, not grant
);
```

---

## Step 3.6: Companies Table RLS

Add to migration file:

```sql
-- =============================================
-- CRM_COMPANIES TABLE RLS
-- =============================================

-- Policy: Admins can manage all companies
CREATE POLICY "Admins full access to companies"
ON crm_companies
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Policy: Internal users can view all companies
CREATE POLICY "Internal users can view companies"
ON crm_companies
FOR SELECT
TO authenticated
USING (is_internal_user());

-- Policy: Agency users can view only their own company
CREATE POLICY "Agency users can view their company"
ON crm_companies
FOR SELECT
TO authenticated
USING (
    get_user_role() IN ('agency_user', 'read_only')
    AND id = get_user_company()
);

-- Policy: Agency users can update their own company (limited fields)
CREATE POLICY "Agency users can update their company"
ON crm_companies
FOR UPDATE
TO authenticated
USING (
    get_user_role() = 'agency_user'
    AND id = get_user_company()
)
WITH CHECK (
    get_user_role() = 'agency_user'
    AND id = get_user_company()
);
```

---

## Step 3.7: Vacancies Table RLS

Add to migration file:

```sql
-- =============================================
-- VACANCIES TABLE RLS
-- =============================================

-- Policy: Admins and internal users can view all vacancies
CREATE POLICY "Internal users full access to vacancies"
ON vacancies
FOR ALL
TO authenticated
USING (is_internal_user())
WITH CHECK (is_internal_user());

-- Policy: Agency users can manage their own vacancies
CREATE POLICY "Agency users can view their vacancies"
ON vacancies
FOR SELECT
TO authenticated
USING (
    get_user_role() IN ('agency_user', 'read_only')
    AND company_id = get_user_company()
);

CREATE POLICY "Agency users can create vacancies"
ON vacancies
FOR INSERT
TO authenticated
WITH CHECK (
    get_user_role() = 'agency_user'
    AND company_id = get_user_company()
);

CREATE POLICY "Agency users can update their vacancies"
ON vacancies
FOR UPDATE
TO authenticated
USING (
    get_user_role() = 'agency_user'
    AND company_id = get_user_company()
)
WITH CHECK (
    get_user_role() = 'agency_user'
    AND company_id = get_user_company()
);

CREATE POLICY "Agency users can delete their vacancies"
ON vacancies
FOR DELETE
TO authenticated
USING (
    get_user_role() = 'agency_user'
    AND company_id = get_user_company()
);
```

---

## Step 3.8: Taxonomy Tables RLS (Branches, Professions, Statuses)

Add to migration file:

```sql
-- =============================================
-- TAXONOMY TABLES RLS
-- =============================================

-- Branches: Read for all, write for admins only
CREATE POLICY "All authenticated users can view branches"
ON branches
FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage branches"
ON branches
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Professions: Read for all, write for admins only
CREATE POLICY "All authenticated users can view professions"
ON professions
FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage professions"
ON professions
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Candidate Statuses: Read for all, write for admins only
CREATE POLICY "All authenticated users can view statuses"
ON candidate_statuses
FOR SELECT
TO authenticated
USING (is_active = true);

CREATE POLICY "Admins can manage statuses"
ON candidate_statuses
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Tags: Read for all, write for internal users
CREATE POLICY "All authenticated users can view tags"
ON tags
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Internal users can manage tags"
ON tags
FOR ALL
TO authenticated
USING (is_internal_user())
WITH CHECK (is_internal_user());
```

---

## Step 3.9: Junction Tables RLS

Add to migration file:

```sql
-- =============================================
-- JUNCTION TABLES RLS
-- =============================================

-- Candidate Branches: Inherit candidate permissions
CREATE POLICY "Users with candidate access can view branches"
ON candidate_branches
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM candidates
        WHERE id = candidate_id
        -- RLS on candidates table handles visibility
    )
);

CREATE POLICY "Internal users can manage candidate branches"
ON candidate_branches
FOR ALL
TO authenticated
USING (is_internal_user())
WITH CHECK (is_internal_user());

-- Candidate Professions: Similar to branches
CREATE POLICY "Users with candidate access can view professions"
ON candidate_professions
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM candidates
        WHERE id = candidate_id
    )
);

CREATE POLICY "Internal users can manage candidate professions"
ON candidate_professions
FOR ALL
TO authenticated
USING (is_internal_user())
WITH CHECK (is_internal_user());

-- Candidate Tags: Similar pattern
CREATE POLICY "Users with candidate access can view tags"
ON candidate_tags
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM candidates
        WHERE id = candidate_id
    )
);

CREATE POLICY "Internal users can manage candidate tags"
ON candidate_tags
FOR ALL
TO authenticated
USING (is_internal_user())
WITH CHECK (is_internal_user());

-- Candidate Status History: View with candidate, write for internal
CREATE POLICY "Users with candidate access can view status history"
ON candidate_status_history
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM candidates
        WHERE id = candidate_id
    )
);

CREATE POLICY "Internal users can manage status history"
ON candidate_status_history
FOR INSERT
TO authenticated
WITH CHECK (is_internal_user());
```

---

## Step 3.10: Activities Table RLS

Add to migration file:

```sql
-- =============================================
-- ACTIVITIES TABLE RLS
-- =============================================

-- Policy: Users can view activities for entities they can access
CREATE POLICY "Users can view activities for accessible entities"
ON crm_activities
FOR SELECT
TO authenticated
USING (
    CASE entity_type
        WHEN 'candidate' THEN
            EXISTS (SELECT 1 FROM candidates WHERE id = entity_id)
        WHEN 'vacancy' THEN
            EXISTS (SELECT 1 FROM vacancies WHERE id = entity_id)
        WHEN 'deal' THEN
            EXISTS (SELECT 1 FROM sales WHERE id = entity_id)
        WHEN 'company' THEN
            EXISTS (SELECT 1 FROM crm_companies WHERE id = entity_id)
        ELSE false
    END
);

-- Policy: Internal users and call agents can create activities
CREATE POLICY "Internal users can create activities"
ON crm_activities
FOR INSERT
TO authenticated
WITH CHECK (
    get_user_role() IN ('admin', 'internal_recruiter', 'call_agent')
);

-- Policy: Users can update their own activities
CREATE POLICY "Users can update own activities"
ON crm_activities
FOR UPDATE
TO authenticated
USING (created_by = auth.uid())
WITH CHECK (created_by = auth.uid());

-- Policy: Admins can delete activities
CREATE POLICY "Admins can delete activities"
ON crm_activities
FOR DELETE
TO authenticated
USING (is_admin());
```

---

## Step 3.11: User Roles Table RLS

Add to migration file:

```sql
-- =============================================
-- USER_ROLES TABLE RLS
-- =============================================

-- Policy: Admins can manage all user roles
CREATE POLICY "Admins can manage user roles"
ON user_roles
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Policy: Users can view their own role
CREATE POLICY "Users can view own role"
ON user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Policy: Internal recruiters can view all user roles
CREATE POLICY "Internal recruiters can view user roles"
ON user_roles
FOR SELECT
TO authenticated
USING (
    get_user_role() = 'internal_recruiter'
);
```

---

## Step 3.12: Create Redaction Helper Functions

Add to migration file:

```sql
-- =============================================
-- REDACTION HELPER FUNCTIONS
-- =============================================

-- Function: Get candidate with redaction based on user permissions
CREATE OR REPLACE FUNCTION get_candidate_with_redaction(candidate_uuid UUID)
RETURNS TABLE (
    id UUID,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    location_country TEXT,
    location_region TEXT,
    location_city TEXT,
    linkedin_url TEXT,
    cv_url TEXT,
    availability candidate_availability,
    rate_indication NUMERIC,
    is_redacted BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
    user_role TEXT;
    user_company UUID;
    is_shared BOOLEAN;
BEGIN
    user_role := get_user_role();
    user_company := get_user_company();
    
    -- Check if candidate is shared with user's company
    SELECT EXISTS (
        SELECT 1 FROM candidate_visibility cv
        WHERE cv.candidate_id = candidate_uuid
        AND cv.company_id = user_company
        AND cv.visibility_level = 'shared'
    ) INTO is_shared;
    
    -- Return redacted or full data based on permissions
    RETURN QUERY
    SELECT 
        c.id,
        CASE 
            WHEN user_role IN ('admin', 'internal_recruiter', 'call_agent') THEN c.first_name
            WHEN user_role = 'agency_user' AND is_shared THEN c.first_name
            ELSE '*** REDACTED ***'
        END AS first_name,
        CASE 
            WHEN user_role IN ('admin', 'internal_recruiter', 'call_agent') THEN c.last_name
            WHEN user_role = 'agency_user' AND is_shared THEN c.last_name
            ELSE substring(c.last_name from 1 for 1) || '***'
        END AS last_name,
        CASE 
            WHEN user_role IN ('admin', 'internal_recruiter', 'call_agent') THEN c.email
            WHEN user_role = 'agency_user' AND is_shared THEN c.email
            ELSE NULL
        END AS email,
        CASE 
            WHEN user_role IN ('admin', 'internal_recruiter', 'call_agent') THEN c.phone
            WHEN user_role = 'agency_user' AND is_shared THEN c.phone
            ELSE NULL
        END AS phone,
        c.location_country,
        c.location_region,
        CASE 
            WHEN user_role IN ('admin', 'internal_recruiter', 'call_agent') THEN c.location_city
            WHEN user_role = 'agency_user' AND is_shared THEN c.location_city
            ELSE NULL
        END AS location_city,
        CASE 
            WHEN user_role IN ('admin', 'internal_recruiter', 'call_agent') THEN c.linkedin_url
            WHEN user_role = 'agency_user' AND is_shared THEN c.linkedin_url
            ELSE NULL
        END AS linkedin_url,
        CASE 
            WHEN user_role IN ('admin', 'internal_recruiter', 'call_agent') THEN c.cv_url
            WHEN user_role = 'agency_user' AND is_shared THEN c.cv_url
            ELSE NULL
        END AS cv_url,
        c.availability,
        c.rate_indication,
        NOT (user_role IN ('admin', 'internal_recruiter', 'call_agent') OR is_shared) AS is_redacted
    FROM candidates c
    WHERE c.id = candidate_uuid
    AND c.deleted_at IS NULL;
END;
$$;
```

---

## Step 3.13: Apply RLS Migration

```bash
# Push RLS migration to dev Supabase
supabase db push
```

**Expected output:**
```
Applying migration [timestamp]_user_roles_and_rls.sql...
Migration applied successfully.
```

---

## Step 3.14: Create Test Users for Each Role

### In Supabase Dashboard

1. Go to Authentication → Users
2. Create test users:

**Admin User:**
- Email: `admin@test.nl`
- Password: Strong password
- After creation, note user ID

**Internal Recruiter:**
- Email: `recruiter@test.nl`
- Password: Strong password

**Call Agent:**
- Email: `callagent@test.nl`
- Password: Strong password

**Agency User:**
- Email: `agency@test.nl`
- Password: Strong password

**Read-only User:**
- Email: `readonly@test.nl`
- Password: Strong password

### Assign Roles via SQL Editor

```sql
-- Get test company ID
SELECT id FROM crm_companies WHERE name = 'Test Agency A';

-- Assign roles (replace UUIDs with actual user IDs)
INSERT INTO user_roles (user_id, role, company_id) VALUES
('[admin-user-id]', 'admin', NULL),
('[recruiter-user-id]', 'internal_recruiter', NULL),
('[callagent-user-id]', 'call_agent', NULL),
('[agency-user-id]', 'agency_user', '[test-agency-id]'),
('[readonly-user-id]', 'read_only', NULL);
```

---

## Step 3.15: Test RLS Policies

### Test Checklist

Use Supabase client or SQL Editor to test as different users.

**Test as Admin:**
- [ ] Can view all candidates
- [ ] Can create candidate
- [ ] Can update any candidate
- [ ] Can delete candidate
- [ ] Can manage companies
- [ ] Can manage taxonomy

**Test as Internal Recruiter:**
- [ ] Can view all candidates
- [ ] Can create candidate
- [ ] Can update candidate
- [ ] Cannot directly delete (only soft delete)
- [ ] Can unlock candidates for agencies

**Test as Call Agent:**
- [ ] Can view all candidates
- [ ] Can update candidate (enrichment)
- [ ] Can create activities
- [ ] Cannot delete candidates
- [ ] Cannot unlock candidates

**Test as Agency User:**
- [ ] Can view only permitted candidates (in allowed branches)
- [ ] Sees redacted data by default
- [ ] Can view full data for unlocked candidates
- [ ] Cannot view candidates outside allowed branches
- [ ] Can create vacancies
- [ ] Can view only own company vacancies

**Test as Read-only:**
- [ ] Can view permitted data
- [ ] Cannot create/update/delete anything

### Manual Testing Script

```sql
-- Login as different users via Supabase Auth
-- Then test queries:

-- Should return candidates based on role
SELECT * FROM candidates LIMIT 10;

-- Should apply redaction for agency users
SELECT * FROM get_candidate_with_redaction('[candidate-id]');

-- Should filter by company for agency users
SELECT * FROM vacancies LIMIT 10;

-- Should allow/deny based on role
INSERT INTO candidates (first_name, last_name, email)
VALUES ('Test', 'RLS', 'test-rls@example.com');
```

---

## Step 3.16: Security Documentation

Create `docs/security-model.md`:

```markdown
# Security Model Documentation

## Overview
All access control is enforced via PostgreSQL Row Level Security (RLS) at the database layer.

## Roles

### Admin
- Full access to all tables and operations
- Can manage user roles
- Can manage taxonomy (branches, professions, statuses)
- Can unlock candidates for agencies

### Internal Recruiter
- Full access to candidates (view, create, update)
- Can unlock candidates for agencies
- Can view all companies and vacancies
- Cannot directly delete data (soft delete only)

### Call Agent
- Can view all candidates
- Can update candidates (data enrichment)
- Can create activities (call logs, notes)
- Cannot unlock candidates
- Cannot delete data

### Agency User
- Can view only candidates in allowed branches
- Sees redacted candidate data by default
- Can view full data after unlock approval
- Can create/manage own vacancies
- Can view own company profile only

### Read-only
- View-only access to permitted data
- Cannot create/update/delete

## Redaction Logic

**Redacted Fields:**
- Full name (shows first initial of last name only)
- Email address
- Phone number
- LinkedIn URL
- CV URL
- Precise city location

**Visible Fields:**
- Country and region
- Availability
- Rate indication
- Branches and professions

## Unlock Workflow

1. Agency user requests unlock (creates visibility record)
2. Admin or Internal Recruiter approves
3. Visibility level changes from 'redacted' to 'shared'
4. Agency can now see full candidate data

## Testing

See test procedures in Phase 3 development plan.

## Security Checklist

- [ ] RLS enabled on all tables
- [ ] Policies tested for each role
- [ ] No frontend-only security
- [ ] Service role key secured (not in frontend)
- [ ] Regular security audits planned
```

---

## Deliverables Checklist

- [ ] User roles table created
- [ ] Helper functions created (get_user_role, is_admin, etc.)
- [ ] RLS enabled on all custom tables
- [ ] Policies created for all tables and all roles
- [ ] Redaction helper function created
- [ ] Test users created for each role
- [ ] All policies tested with test users
- [ ] Security model documented
- [ ] Edge cases tested and handled

---

## Troubleshooting

### Issue: Policies block all access

**Solution:**
- Check if RLS is enabled: `SELECT tablename FROM pg_tables WHERE rowsecurity = true;`
- Verify user has role assigned: `SELECT * FROM user_roles WHERE user_id = auth.uid();`
- Check policy conditions in SQL

### Issue: Agency user sees all candidates

**Solution:**
- Verify `get_user_company()` returns correct company ID
- Check `allowed_branches` array in company record
- Review candidate_branches junction table

### Issue: Redaction not working

**Solution:**
- Use `get_candidate_with_redaction()` function instead of direct SELECT
- Or implement redaction in frontend based on `is_redacted` flag

---

## Next Phase

Once Phase 3 is complete, proceed to **Phase 4: Data Migration**.

**Handoff Requirements:**
- All RLS policies tested and working
- Test users created for each role
- Security documentation complete
- Database ready for data import
