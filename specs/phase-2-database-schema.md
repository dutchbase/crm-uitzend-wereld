# Phase 2: Database Schema Extensions

**Duration:** 1 week  
**Prerequisites:** Phase 1 complete (Supabase projects configured)  
**Dependencies:** None (independent tables)

## Objectives

1. Create all custom tables via Supabase migrations
2. Define relationships and constraints
3. Create indexes for performance
4. Implement soft delete mechanism
5. Create database views for redacted data
6. Test all schema changes on dev environment

## Success Criteria

- [ ] All custom tables created with correct structure
- [ ] Foreign key relationships defined and working
- [ ] Indexes created for query performance
- [ ] Soft delete implemented on candidates table
- [ ] Database views created for redacted candidate data
- [ ] Migration tested and validated on dev Supabase
- [ ] Schema documentation complete

---

## Overview of Schema Extensions

We are **extending** Atomic CRM, not modifying its core tables. This approach:
- Preserves ability to pull upstream updates
- Isolates custom logic
- Maintains clean separation

**Atomic CRM Tables (Do Not Modify):**
- `contacts` - original contact management
- `companies` - original company records  
- `sales` - original sales/deals (we'll extend this)
- `tags` - original tagging system
- `activities` - original activity tracking

**New Custom Tables:**
- `candidates` - job seekers (separate from contacts)
- `crm_companies` - recruitment agencies (extends/replaces companies concept)
- `vacancies` - job postings from agencies
- `branches` - industry taxonomy
- `professions` - job role taxonomy
- `statuses` - candidate status taxonomy
- `candidate_branches` - many-to-many junction
- `candidate_professions` - many-to-many junction
- `candidate_tags` - many-to-many junction
- `candidate_statuses` - many-to-many junction
- `candidate_visibility` - redaction and sharing control
- `crm_activities` - extended activity tracking

**Extended Tables:**
- `sales` (Atomic CRM deals) - add custom fields

---

## Decision: Contact Linkage Strategy

**Decision:** Keep candidates separate from Atomic CRM contacts table.

**Rationale:**
- Different data models (candidates have professions, branches, rate_indication)
- Different access control requirements (redaction specific to candidates)
- Cleaner RLS policies without coupling
- Can optionally create contact record when candidate converts to client (future)

**Implication:** Candidates and contacts are independent entities.

---

## Step 2.1: Create Base Migration File

### Generate New Migration

```bash
# Navigate to project root
cd atomic-crm

# Ensure Supabase is linked to dev project
supabase link --project-ref [your-dev-project-ref]

# Create new migration
supabase migration new custom_schema_initial

# This creates: supabase/migrations/[timestamp]_custom_schema_initial.sql
```

**Expected output:** New migration file in `supabase/migrations/`

---

## Step 2.2: Taxonomy Tables (Branches, Professions, Statuses)

Add to migration file `[timestamp]_custom_schema_initial.sql`:

```sql
-- =============================================
-- TAXONOMY TABLES
-- =============================================

-- Branches (industry sectors)
CREATE TABLE IF NOT EXISTS branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    parent_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_branches_name ON branches(name);
CREATE INDEX idx_branches_parent ON branches(parent_id);
CREATE INDEX idx_branches_active ON branches(is_active);

-- Professions (job roles)
CREATE TABLE IF NOT EXISTS professions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_professions_name ON professions(name);
CREATE INDEX idx_professions_branch ON professions(branch_id);
CREATE INDEX idx_professions_active ON professions(is_active);

-- Candidate Statuses (custom status taxonomy)
CREATE TABLE IF NOT EXISTS candidate_statuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color TEXT, -- Hex color for UI display
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_candidate_statuses_name ON candidate_statuses(name);
CREATE INDEX idx_candidate_statuses_active ON candidate_statuses(is_active);

-- Update triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_branches_updated_at BEFORE UPDATE ON branches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_professions_updated_at BEFORE UPDATE ON professions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_candidate_statuses_updated_at BEFORE UPDATE ON candidate_statuses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**Validation Query:**
```sql
-- Test: Should return empty tables
SELECT * FROM branches;
SELECT * FROM professions;
SELECT * FROM candidate_statuses;
```

---

## Step 2.3: Companies Table (Recruitment Agencies)

Add to migration file:

```sql
-- =============================================
-- COMPANIES (Recruitment Agencies)
-- =============================================

CREATE TYPE company_type AS ENUM ('agency', 'partner', 'internal');

CREATE TABLE IF NOT EXISTS crm_companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    company_type company_type NOT NULL DEFAULT 'agency',
    allowed_branches UUID[] DEFAULT '{}', -- Array of branch IDs
    allowed_professions UUID[] DEFAULT '{}', -- Array of profession IDs
    contact_email TEXT,
    contact_phone TEXT,
    website TEXT,
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_companies_name ON crm_companies(name);
CREATE INDEX idx_companies_type ON crm_companies(company_type);
CREATE INDEX idx_companies_active ON crm_companies(is_active);
CREATE INDEX idx_companies_allowed_branches ON crm_companies USING GIN(allowed_branches);
CREATE INDEX idx_companies_allowed_professions ON crm_companies USING GIN(allowed_professions);

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON crm_companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert Internet Nederland as internal company
INSERT INTO crm_companies (name, company_type, is_active)
VALUES ('Internet Nederland', 'internal', true)
ON CONFLICT DO NOTHING;
```

**Note:** Using `crm_companies` to avoid conflict with Atomic CRM's `companies` table.

**Validation Query:**
```sql
SELECT * FROM crm_companies WHERE company_type = 'internal';
-- Should return Internet Nederland
```

---

## Step 2.4: Candidates Table (Core Entity)

Add to migration file:

```sql
-- =============================================
-- CANDIDATES (Job Seekers)
-- =============================================

CREATE TYPE candidate_availability AS ENUM (
    'immediately',
    'within_1_month',
    'within_3_months',
    'not_available',
    'unknown'
);

CREATE TABLE IF NOT EXISTS candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Basic Information
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    
    -- Location
    location_country TEXT,
    location_region TEXT,
    location_city TEXT,
    
    -- Professional
    linkedin_url TEXT,
    cv_url TEXT, -- Stored in Supabase Storage
    availability candidate_availability DEFAULT 'unknown',
    rate_indication NUMERIC(10, 2), -- Hourly rate in euros
    
    -- Metadata
    source TEXT, -- Where candidate came from (e.g., 'LinkedIn', 'Referral', 'Website')
    notes TEXT, -- Internal notes
    
    -- Lifecycle
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    deleted_at TIMESTAMPTZ, -- Soft delete
    
    -- Constraints
    CONSTRAINT email_or_phone_required CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

-- Indexes
CREATE INDEX idx_candidates_email ON candidates(email);
CREATE INDEX idx_candidates_phone ON candidates(phone);
CREATE INDEX idx_candidates_country ON candidates(location_country);
CREATE INDEX idx_candidates_region ON candidates(location_region);
CREATE INDEX idx_candidates_availability ON candidates(availability);
CREATE INDEX idx_candidates_active ON candidates(is_active);
CREATE INDEX idx_candidates_deleted ON candidates(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_candidates_created ON candidates(created_at);
CREATE INDEX idx_candidates_source ON candidates(source);

-- Full-text search index on name
CREATE INDEX idx_candidates_name_search ON candidates 
    USING GIN (to_tsvector('english', first_name || ' ' || last_name));

-- Trigger
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON candidates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**Validation Query:**
```sql
-- Test: Create dummy candidate
INSERT INTO candidates (first_name, last_name, email)
VALUES ('Test', 'Candidate', 'test@example.com')
RETURNING *;

-- Verify soft delete works
UPDATE candidates SET deleted_at = now() WHERE email = 'test@example.com';
SELECT * FROM candidates WHERE deleted_at IS NOT NULL;

-- Clean up
DELETE FROM candidates WHERE email = 'test@example.com';
```

---

## Step 2.5: Junction Tables (Many-to-Many Relationships)

Add to migration file:

```sql
-- =============================================
-- JUNCTION TABLES (Many-to-Many)
-- =============================================

-- Candidate ↔ Branches
CREATE TABLE IF NOT EXISTS candidate_branches (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (candidate_id, branch_id)
);

CREATE INDEX idx_candidate_branches_candidate ON candidate_branches(candidate_id);
CREATE INDEX idx_candidate_branches_branch ON candidate_branches(branch_id);

-- Candidate ↔ Professions
CREATE TABLE IF NOT EXISTS candidate_professions (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    profession_id UUID NOT NULL REFERENCES professions(id) ON DELETE CASCADE,
    years_experience INTEGER,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (candidate_id, profession_id)
);

CREATE INDEX idx_candidate_professions_candidate ON candidate_professions(candidate_id);
CREATE INDEX idx_candidate_professions_profession ON candidate_professions(profession_id);

-- Candidate ↔ Statuses (timeline of status changes)
CREATE TABLE IF NOT EXISTS candidate_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    status_id UUID NOT NULL REFERENCES candidate_statuses(id) ON DELETE RESTRICT,
    changed_by UUID, -- User ID (future auth integration)
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_candidate_status_history_candidate ON candidate_status_history(candidate_id);
CREATE INDEX idx_candidate_status_history_status ON candidate_status_history(status_id);
CREATE INDEX idx_candidate_status_history_created ON candidate_status_history(created_at);

-- Candidate ↔ Tags (reuse Atomic CRM tags table if exists, or create)
-- Check if Atomic CRM tags table exists, if not, create
CREATE TABLE IF NOT EXISTS tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    color TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS candidate_tags (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (candidate_id, tag_id)
);

CREATE INDEX idx_candidate_tags_candidate ON candidate_tags(candidate_id);
CREATE INDEX idx_candidate_tags_tag ON candidate_tags(tag_id);
```

**Validation Query:**
```sql
-- Test: Create relationships
INSERT INTO candidates (first_name, last_name, email) 
VALUES ('Test', 'User', 'test2@example.com') RETURNING id;

INSERT INTO branches (name) VALUES ('IT') RETURNING id;
INSERT INTO professions (name) VALUES ('Developer') RETURNING id;

-- Use returned IDs to create junction records
INSERT INTO candidate_branches (candidate_id, branch_id)
VALUES ('[candidate-id]', '[branch-id]');

-- Clean up
DELETE FROM candidates WHERE email = 'test2@example.com';
DELETE FROM branches WHERE name = 'IT';
DELETE FROM professions WHERE name = 'Developer';
```

---

## Step 2.6: Candidate Visibility (Redaction & Sharing)

Add to migration file:

```sql
-- =============================================
-- CANDIDATE VISIBILITY (Redaction & Sharing)
-- =============================================

CREATE TYPE visibility_level AS ENUM ('redacted', 'shared');

CREATE TABLE IF NOT EXISTS candidate_visibility (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES crm_companies(id) ON DELETE CASCADE,
    visibility_level visibility_level NOT NULL DEFAULT 'redacted',
    unlocked_at TIMESTAMPTZ,
    unlocked_by UUID, -- User ID who unlocked
    unlock_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    
    -- One visibility record per candidate-company pair
    UNIQUE (candidate_id, company_id)
);

CREATE INDEX idx_visibility_candidate ON candidate_visibility(candidate_id);
CREATE INDEX idx_visibility_company ON candidate_visibility(company_id);
CREATE INDEX idx_visibility_level ON candidate_visibility(visibility_level);
CREATE INDEX idx_visibility_unlocked ON candidate_visibility(unlocked_at);

CREATE TRIGGER update_visibility_updated_at BEFORE UPDATE ON candidate_visibility
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**Validation Query:**
```sql
-- Test visibility record
INSERT INTO candidates (first_name, last_name, email) 
VALUES ('Private', 'Candidate', 'private@example.com') RETURNING id;

INSERT INTO crm_companies (name, company_type) 
VALUES ('Test Agency', 'agency') RETURNING id;

INSERT INTO candidate_visibility (candidate_id, company_id, visibility_level)
VALUES ('[candidate-id]', '[company-id]', 'redacted')
RETURNING *;

-- Clean up
DELETE FROM candidate_visibility WHERE candidate_id = '[candidate-id]';
DELETE FROM candidates WHERE email = 'private@example.com';
DELETE FROM crm_companies WHERE name = 'Test Agency';
```

---

## Step 2.7: Vacancies Table

Add to migration file:

```sql
-- =============================================
-- VACANCIES (Job Postings)
-- =============================================

CREATE TYPE vacancy_status AS ENUM ('open', 'paused', 'closed', 'cancelled');

CREATE TABLE IF NOT EXISTS vacancies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES crm_companies(id) ON DELETE RESTRICT,
    
    -- Vacancy Details
    title TEXT NOT NULL,
    description TEXT,
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    profession_id UUID REFERENCES professions(id) ON DELETE SET NULL,
    
    -- Location
    location_country TEXT,
    location_region TEXT,
    location_city TEXT,
    is_remote BOOLEAN DEFAULT false,
    
    -- Requirements
    required_count INTEGER DEFAULT 1,
    min_rate NUMERIC(10, 2),
    max_rate NUMERIC(10, 2),
    
    -- Timeline
    start_date DATE,
    end_date DATE,
    application_deadline DATE,
    
    -- Status
    status vacancy_status DEFAULT 'open',
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    closed_at TIMESTAMPTZ
);

CREATE INDEX idx_vacancies_company ON vacancies(company_id);
CREATE INDEX idx_vacancies_branch ON vacancies(branch_id);
CREATE INDEX idx_vacancies_profession ON vacancies(profession_id);
CREATE INDEX idx_vacancies_status ON vacancies(status);
CREATE INDEX idx_vacancies_location ON vacancies(location_country, location_region);
CREATE INDEX idx_vacancies_dates ON vacancies(start_date, end_date);

CREATE TRIGGER update_vacancies_updated_at BEFORE UPDATE ON vacancies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**Validation Query:**
```sql
-- Test vacancy creation
INSERT INTO crm_companies (name, company_type) 
VALUES ('Recruitment Co', 'agency') RETURNING id;

INSERT INTO vacancies (company_id, title, status)
VALUES ('[company-id]', 'Test Vacancy', 'open')
RETURNING *;

-- Clean up
DELETE FROM vacancies WHERE title = 'Test Vacancy';
DELETE FROM crm_companies WHERE name = 'Recruitment Co';
```

---

## Step 2.8: Extend Deals Table (Atomic CRM)

Decision: Extend existing `sales` table from Atomic CRM rather than create new table.

Add to migration file:

```sql
-- =============================================
-- EXTEND ATOMIC CRM DEALS (sales table)
-- =============================================

-- Add custom fields to existing sales table
ALTER TABLE sales ADD COLUMN IF NOT EXISTS order_number TEXT;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(10, 2);
ALTER TABLE sales ADD COLUMN IF NOT EXISTS hours_per_week INTEGER;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS invoice_reference TEXT;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS payment_status TEXT;

-- Indexes on new fields
CREATE INDEX IF NOT EXISTS idx_sales_order_number ON sales(order_number);
CREATE INDEX IF NOT EXISTS idx_sales_dates ON sales(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_sales_payment_status ON sales(payment_status);

-- Note: Keep existing Atomic CRM sales fields:
-- - id, company_id, stage, amount, expected_close_date, etc.
```

**Validation Query:**
```sql
-- Verify new columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'sales' 
AND column_name IN ('order_number', 'hourly_rate', 'hours_per_week');
```

---

## Step 2.9: Extended Activities Table

Add to migration file:

```sql
-- =============================================
-- EXTENDED ACTIVITIES
-- =============================================

CREATE TYPE crm_activity_type AS ENUM (
    'call',
    'email',
    'note',
    'status_change',
    'meeting',
    'task',
    'unlock_request',
    'unlock_granted'
);

CREATE TYPE entity_type AS ENUM ('candidate', 'vacancy', 'deal', 'company');

CREATE TABLE IF NOT EXISTS crm_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Entity reference (polymorphic)
    entity_type entity_type NOT NULL,
    entity_id UUID NOT NULL,
    
    -- Activity details
    activity_type crm_activity_type NOT NULL,
    summary TEXT NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}', -- Flexible data storage
    
    -- User tracking
    created_by UUID, -- User ID (future auth integration)
    assigned_to UUID, -- User ID (for tasks)
    
    -- Timeline
    created_at TIMESTAMPTZ DEFAULT now(),
    due_date TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

CREATE INDEX idx_activities_entity ON crm_activities(entity_type, entity_id);
CREATE INDEX idx_activities_type ON crm_activities(activity_type);
CREATE INDEX idx_activities_created_by ON crm_activities(created_by);
CREATE INDEX idx_activities_created_at ON crm_activities(created_at DESC);
CREATE INDEX idx_activities_due ON crm_activities(due_date) WHERE due_date IS NOT NULL;

-- GIN index for JSONB metadata queries
CREATE INDEX idx_activities_metadata ON crm_activities USING GIN(metadata);
```

**Validation Query:**
```sql
-- Test activity creation
INSERT INTO candidates (first_name, last_name, email) 
VALUES ('Activity', 'Test', 'activity@example.com') RETURNING id;

INSERT INTO crm_activities (entity_type, entity_id, activity_type, summary)
VALUES ('candidate', '[candidate-id]', 'call', 'Test call logged')
RETURNING *;

-- Query activities for candidate
SELECT * FROM crm_activities 
WHERE entity_type = 'candidate' AND entity_id = '[candidate-id]';

-- Clean up
DELETE FROM crm_activities WHERE summary = 'Test call logged';
DELETE FROM candidates WHERE email = 'activity@example.com';
```

---

## Step 2.10: Database Views (Redacted Candidates)

Add to migration file:

```sql
-- =============================================
-- DATABASE VIEWS (Redacted Data)
-- =============================================

-- View: Redacted Candidates (for agency users)
CREATE OR REPLACE VIEW candidates_redacted AS
SELECT 
    c.id,
    '*** REDACTED ***' AS first_name,
    substring(c.last_name from 1 for 1) || '***' AS last_name, -- Show first initial only
    NULL AS email,
    NULL AS phone,
    c.location_country,
    c.location_region,
    NULL AS location_city,
    NULL AS linkedin_url,
    NULL AS cv_url,
    c.availability,
    c.rate_indication,
    c.created_at,
    c.updated_at,
    c.is_active
FROM candidates c
WHERE c.deleted_at IS NULL;

-- View: Candidate with current status
CREATE OR REPLACE VIEW candidates_with_status AS
SELECT 
    c.*,
    cs.name AS current_status,
    cs.color AS status_color,
    csh.created_at AS status_changed_at
FROM candidates c
LEFT JOIN LATERAL (
    SELECT status_id, created_at
    FROM candidate_status_history
    WHERE candidate_id = c.id
    ORDER BY created_at DESC
    LIMIT 1
) csh ON true
LEFT JOIN candidate_statuses cs ON cs.id = csh.status_id
WHERE c.deleted_at IS NULL;

-- View: Candidates with full profile (for internal users)
CREATE OR REPLACE VIEW candidates_full AS
SELECT 
    c.*,
    array_agg(DISTINCT b.name) FILTER (WHERE b.name IS NOT NULL) AS branches,
    array_agg(DISTINCT p.name) FILTER (WHERE p.name IS NOT NULL) AS professions,
    array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL) AS tags,
    cs.name AS current_status
FROM candidates c
LEFT JOIN candidate_branches cb ON cb.candidate_id = c.id
LEFT JOIN branches b ON b.id = cb.branch_id
LEFT JOIN candidate_professions cp ON cp.candidate_id = c.id
LEFT JOIN professions p ON p.id = cp.profession_id
LEFT JOIN candidate_tags ct ON ct.candidate_id = c.id
LEFT JOIN tags t ON t.id = ct.tag_id
LEFT JOIN LATERAL (
    SELECT cs.name
    FROM candidate_status_history csh
    JOIN candidate_statuses cs ON cs.id = csh.status_id
    WHERE csh.candidate_id = c.id
    ORDER BY csh.created_at DESC
    LIMIT 1
) cs ON true
WHERE c.deleted_at IS NULL
GROUP BY c.id, cs.name;
```

**Validation Query:**
```sql
-- Test views
SELECT * FROM candidates_redacted LIMIT 5;
SELECT * FROM candidates_with_status LIMIT 5;
SELECT * FROM candidates_full LIMIT 5;
```

---

## Step 2.11: Apply Migration to Dev Environment

### Push Migration to Supabase

```bash
# Ensure linked to dev project
supabase db push

# If successful, migration is applied to dev Supabase
```

**Expected output:**
```
Applying migration [timestamp]_custom_schema_initial.sql...
Migration applied successfully.
```

### Verify in Supabase Dashboard

1. Go to https://supabase.com
2. Open dev project
3. Go to Table Editor
4. Verify new tables exist:
   - candidates
   - crm_companies
   - vacancies
   - branches
   - professions
   - candidate_statuses
   - Junction tables
   - candidate_visibility
   - crm_activities

### Test Queries in SQL Editor

Run validation queries from each step in Supabase SQL Editor.

---

## Step 2.12: Seed Data (Optional Development Data)

Create seed data file: `supabase/seed.sql`

```sql
-- =============================================
-- SEED DATA (Development/Testing)
-- =============================================

-- Branches
INSERT INTO branches (name, description) VALUES
('IT & Technology', 'Information technology and software'),
('Healthcare', 'Medical and healthcare services'),
('Finance', 'Banking and financial services'),
('Construction', 'Building and construction'),
('Logistics', 'Transportation and logistics')
ON CONFLICT (name) DO NOTHING;

-- Professions
INSERT INTO professions (name, description) VALUES
('Software Developer', 'Full-stack or specialized developer'),
('Nurse', 'Registered nurse'),
('Accountant', 'Financial accounting professional'),
('Project Manager', 'Project coordination and management'),
('Truck Driver', 'Commercial vehicle driver')
ON CONFLICT (name) DO NOTHING;

-- Candidate Statuses
INSERT INTO candidate_statuses (name, description, color, sort_order) VALUES
('New Lead', 'Newly added candidate', '#3B82F6', 1),
('Contacted', 'Initial contact made', '#10B981', 2),
('Qualified', 'Candidate qualified for placement', '#F59E0B', 3),
('Placed', 'Successfully placed with agency', '#8B5CF6', 4),
('Inactive', 'No longer seeking opportunities', '#6B7280', 5)
ON CONFLICT (name) DO NOTHING;

-- Test Companies
INSERT INTO crm_companies (name, company_type, contact_email) VALUES
('Internet Nederland', 'internal', 'info@internetnederland.nl'),
('Test Agency A', 'agency', 'contact@agencya.nl'),
('Test Agency B', 'agency', 'contact@agencyb.nl')
ON CONFLICT DO NOTHING;
```

Apply seed data:

```bash
# In Supabase dashboard SQL Editor, run seed.sql content
# Or via CLI (if supported):
supabase db seed
```

---

## Step 2.13: Schema Documentation

Create `docs/database-schema.md`:

```markdown
# Database Schema Documentation

## Overview
Custom schema extensions for Atomic CRM recruitment platform.

## Tables

### candidates
Core table for job seekers/leads.

**Fields:**
- `id` (UUID): Primary key
- `first_name`, `last_name`: Candidate name
- `email`, `phone`: Contact information
- `location_*`: Geographic data
- `availability`: Current availability status
- `rate_indication`: Expected hourly rate
- `deleted_at`: Soft delete timestamp

**Relationships:**
- Many-to-many with branches
- Many-to-many with professions
- Many-to-many with tags
- One-to-many with activities
- One-to-many with visibility records

### crm_companies
Recruitment agencies and partners.

**Company Types:**
- `agency`: External recruitment agency
- `partner`: Partner organization
- `internal`: Internet Nederland

**Fields:**
- `allowed_branches`: Array of branch UUIDs agency can access
- `allowed_professions`: Array of profession UUIDs agency can access

### vacancies
Job postings from recruitment agencies.

**Status Values:**
- `open`: Accepting candidates
- `paused`: Temporarily not accepting
- `closed`: Successfully filled
- `cancelled`: Cancelled before filling

### candidate_visibility
Controls redaction and sharing with agencies.

**Visibility Levels:**
- `redacted`: Agency sees anonymized data
- `shared`: Agency sees full data (after unlock)

## Views

### candidates_redacted
Anonymized candidate data for agency users.

### candidates_full
Complete candidate profile with all relationships.

### candidates_with_status
Candidates with their current status.

## Indexes

See migration file for complete index list. Key indexes:
- Candidate email/phone for lookup
- Foreign keys for joins
- Status and availability for filtering
- Full-text search on candidate names

## Soft Delete

Candidates use `deleted_at` field for soft delete. All queries should filter:
```sql
WHERE deleted_at IS NULL
```
```

Create `docs/er-diagram.md` with schema relationships (can use Mermaid or dbdiagram.io).

---

## Deliverables Checklist

- [ ] Migration file created with all tables
- [ ] Migration applied to dev Supabase successfully
- [ ] All tables visible in Supabase dashboard
- [ ] Validation queries executed successfully
- [ ] Indexes created and verified
- [ ] Database views created
- [ ] Seed data applied (optional)
- [ ] Schema documentation complete
- [ ] ER diagram created

---

## Troubleshooting

### Issue: Migration fails with "relation already exists"

**Solution:**
```sql
-- Use IF NOT EXISTS in all CREATE TABLE statements
CREATE TABLE IF NOT EXISTS candidates (...);
```

### Issue: Foreign key constraint violations

**Solution:**
- Ensure referenced tables are created first
- Check order of table creation in migration file

### Issue: GIN index fails

**Solution:**
- Ensure column is JSONB or array type
- Check PostgreSQL version supports GIN indexes

---

## Next Phase

Once Phase 2 is complete, proceed to **Phase 3: Row Level Security Policies**.

**Handoff Requirements:**
- All tables created and validated
- Schema documentation complete
- Dev environment ready for RLS policy development
