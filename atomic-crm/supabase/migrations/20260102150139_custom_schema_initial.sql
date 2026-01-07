-- =============================================
-- Phase 2: Custom Schema Extensions
-- Migration: custom_schema_initial
-- Purpose: Extend Atomic CRM with recruitment platform functionality
-- =============================================

-- =============================================
-- Step 2.2: TAXONOMY TABLES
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

CREATE INDEX IF NOT EXISTS idx_branches_name ON branches(name);
CREATE INDEX IF NOT EXISTS idx_branches_parent ON branches(parent_id);
CREATE INDEX IF NOT EXISTS idx_branches_active ON branches(is_active);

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

CREATE INDEX IF NOT EXISTS idx_professions_name ON professions(name);
CREATE INDEX IF NOT EXISTS idx_professions_branch ON professions(branch_id);
CREATE INDEX IF NOT EXISTS idx_professions_active ON professions(is_active);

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

CREATE INDEX IF NOT EXISTS idx_candidate_statuses_name ON candidate_statuses(name);
CREATE INDEX IF NOT EXISTS idx_candidate_statuses_active ON candidate_statuses(is_active);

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

-- =============================================
-- Step 2.3: COMPANIES (Recruitment Agencies)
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

CREATE INDEX IF NOT EXISTS idx_crm_companies_name ON crm_companies(name);
CREATE INDEX IF NOT EXISTS idx_crm_companies_type ON crm_companies(company_type);
CREATE INDEX IF NOT EXISTS idx_crm_companies_active ON crm_companies(is_active);
CREATE INDEX IF NOT EXISTS idx_crm_companies_allowed_branches ON crm_companies USING GIN(allowed_branches);
CREATE INDEX IF NOT EXISTS idx_crm_companies_allowed_professions ON crm_companies USING GIN(allowed_professions);

CREATE TRIGGER update_crm_companies_updated_at BEFORE UPDATE ON crm_companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert Internet Nederland as internal company
INSERT INTO crm_companies (name, company_type, is_active)
VALUES ('Internet Nederland', 'internal', true)
ON CONFLICT DO NOTHING;

-- =============================================
-- Step 2.4: CANDIDATES (Job Seekers)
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
CREATE INDEX IF NOT EXISTS idx_candidates_email ON candidates(email);
CREATE INDEX IF NOT EXISTS idx_candidates_phone ON candidates(phone);
CREATE INDEX IF NOT EXISTS idx_candidates_country ON candidates(location_country);
CREATE INDEX IF NOT EXISTS idx_candidates_region ON candidates(location_region);
CREATE INDEX IF NOT EXISTS idx_candidates_availability ON candidates(availability);
CREATE INDEX IF NOT EXISTS idx_candidates_active ON candidates(is_active);
CREATE INDEX IF NOT EXISTS idx_candidates_deleted ON candidates(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_candidates_created ON candidates(created_at);
CREATE INDEX IF NOT EXISTS idx_candidates_source ON candidates(source);

-- Full-text search index on name
CREATE INDEX IF NOT EXISTS idx_candidates_name_search ON candidates 
    USING GIN (to_tsvector('english', first_name || ' ' || last_name));

-- Trigger
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON candidates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Step 2.5: JUNCTION TABLES (Many-to-Many)
-- =============================================

-- Candidate ↔ Branches
CREATE TABLE IF NOT EXISTS candidate_branches (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (candidate_id, branch_id)
);

CREATE INDEX IF NOT EXISTS idx_candidate_branches_candidate ON candidate_branches(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_branches_branch ON candidate_branches(branch_id);

-- Candidate ↔ Professions
CREATE TABLE IF NOT EXISTS candidate_professions (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    profession_id UUID NOT NULL REFERENCES professions(id) ON DELETE CASCADE,
    years_experience INTEGER,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (candidate_id, profession_id)
);

CREATE INDEX IF NOT EXISTS idx_candidate_professions_candidate ON candidate_professions(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_professions_profession ON candidate_professions(profession_id);

-- Candidate ↔ Statuses (timeline of status changes)
CREATE TABLE IF NOT EXISTS candidate_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    status_id UUID NOT NULL REFERENCES candidate_statuses(id) ON DELETE RESTRICT,
    changed_by UUID, -- User ID (future auth integration)
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_candidate_status_history_candidate ON candidate_status_history(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_status_history_status ON candidate_status_history(status_id);
CREATE INDEX IF NOT EXISTS idx_candidate_status_history_created ON candidate_status_history(created_at);

-- Candidate ↔ Tags (reuse existing Atomic CRM tags table)
-- Note: Atomic CRM tags table uses BIGINT IDs, so we use BIGINT for tag_id
CREATE TABLE IF NOT EXISTS candidate_tags (
    candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    tag_id BIGINT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (candidate_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_candidate_tags_candidate ON candidate_tags(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_tags_tag ON candidate_tags(tag_id);

-- =============================================
-- Step 2.6: CANDIDATE VISIBILITY (Redaction & Sharing)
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

CREATE INDEX IF NOT EXISTS idx_visibility_candidate ON candidate_visibility(candidate_id);
CREATE INDEX IF NOT EXISTS idx_visibility_company ON candidate_visibility(company_id);
CREATE INDEX IF NOT EXISTS idx_visibility_level ON candidate_visibility(visibility_level);
CREATE INDEX IF NOT EXISTS idx_visibility_unlocked ON candidate_visibility(unlocked_at);

CREATE TRIGGER update_visibility_updated_at BEFORE UPDATE ON candidate_visibility
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Step 2.7: VACANCIES (Job Postings)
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

CREATE INDEX IF NOT EXISTS idx_vacancies_company ON vacancies(company_id);
CREATE INDEX IF NOT EXISTS idx_vacancies_branch ON vacancies(branch_id);
CREATE INDEX IF NOT EXISTS idx_vacancies_profession ON vacancies(profession_id);
CREATE INDEX IF NOT EXISTS idx_vacancies_status ON vacancies(status);
CREATE INDEX IF NOT EXISTS idx_vacancies_location ON vacancies(location_country, location_region);
CREATE INDEX IF NOT EXISTS idx_vacancies_dates ON vacancies(start_date, end_date);

CREATE TRIGGER update_vacancies_updated_at BEFORE UPDATE ON vacancies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Step 2.8: EXTEND ATOMIC CRM DEALS (deals table)
-- Note: Original plan referenced 'sales' table, but Atomic CRM uses 'deals'
-- =============================================

-- Add custom fields to existing deals table
ALTER TABLE deals ADD COLUMN IF NOT EXISTS order_number TEXT;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(10, 2);
ALTER TABLE deals ADD COLUMN IF NOT EXISTS hours_per_week INTEGER;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS invoice_reference TEXT;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS payment_status TEXT;

-- Indexes on new fields
CREATE INDEX IF NOT EXISTS idx_deals_order_number ON deals(order_number);
CREATE INDEX IF NOT EXISTS idx_deals_dates ON deals(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_deals_payment_status ON deals(payment_status);

-- =============================================
-- Step 2.9: EXTENDED ACTIVITIES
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

CREATE INDEX IF NOT EXISTS idx_crm_activities_entity ON crm_activities(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_crm_activities_type ON crm_activities(activity_type);
CREATE INDEX IF NOT EXISTS idx_crm_activities_created_by ON crm_activities(created_by);
CREATE INDEX IF NOT EXISTS idx_crm_activities_created_at ON crm_activities(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_crm_activities_due ON crm_activities(due_date) WHERE due_date IS NOT NULL;

-- GIN index for JSONB metadata queries
CREATE INDEX IF NOT EXISTS idx_crm_activities_metadata ON crm_activities USING GIN(metadata);

-- =============================================
-- Step 2.10: DATABASE VIEWS (Redacted Data)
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

-- =============================================
-- Enable Row Level Security on new tables
-- Note: RLS policies will be added in Phase 3
-- =============================================

ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE professions ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_professions ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_visibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_activities ENABLE ROW LEVEL SECURITY;
