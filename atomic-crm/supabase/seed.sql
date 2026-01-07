-- =============================================
-- SEED DATA (Development/Testing)
-- Phase 2: Custom Schema Extensions
-- =============================================

-- Branches (industry sectors)
INSERT INTO branches (name, description) VALUES
('IT & Technology', 'Information technology and software'),
('Healthcare', 'Medical and healthcare services'),
('Finance', 'Banking and financial services'),
('Construction', 'Building and construction'),
('Logistics', 'Transportation and logistics'),
('Manufacturing', 'Industrial manufacturing'),
('Retail', 'Retail and e-commerce'),
('Education', 'Education and training'),
('Legal', 'Legal services'),
('Marketing', 'Marketing and communications')
ON CONFLICT (name) DO NOTHING;

-- Professions (job roles)
INSERT INTO professions (name, description) VALUES
('Software Developer', 'Full-stack or specialized developer'),
('Nurse', 'Registered nurse'),
('Accountant', 'Financial accounting professional'),
('Project Manager', 'Project coordination and management'),
('Truck Driver', 'Commercial vehicle driver'),
('Data Analyst', 'Data analysis and reporting'),
('Sales Representative', 'Sales and business development'),
('HR Specialist', 'Human resources professional'),
('Mechanic', 'Technical maintenance and repair'),
('Teacher', 'Education professional')
ON CONFLICT (name) DO NOTHING;

-- Candidate Statuses (workflow stages)
INSERT INTO candidate_statuses (name, description, color, sort_order) VALUES
('New Lead', 'Newly added candidate', '#3B82F6', 1),
('Contacted', 'Initial contact made', '#10B981', 2),
('Qualified', 'Candidate qualified for placement', '#F59E0B', 3),
('Interview Scheduled', 'Interview with agency scheduled', '#8B5CF6', 4),
('Submitted', 'Submitted to agency for review', '#EC4899', 5),
('Placed', 'Successfully placed with agency', '#22C55E', 6),
('On Assignment', 'Currently working on assignment', '#06B6D4', 7),
('Assignment Complete', 'Assignment completed', '#64748B', 8),
('Inactive', 'No longer seeking opportunities', '#6B7280', 9),
('Blacklisted', 'Not eligible for placement', '#EF4444', 10)
ON CONFLICT (name) DO NOTHING;

-- Test Companies (agencies)
-- Note: Internet Nederland is already inserted via migration
-- Using WHERE NOT EXISTS since crm_companies doesn't have unique constraint on name
INSERT INTO crm_companies (name, company_type, contact_email, website, notes)
SELECT 'Test Agency Alpha', 'agency', 'contact@testagencyalpha.nl', 'https://testagencyalpha.nl', 'Test agency for development'
WHERE NOT EXISTS (SELECT 1 FROM crm_companies WHERE name = 'Test Agency Alpha');

INSERT INTO crm_companies (name, company_type, contact_email, website, notes)
SELECT 'Test Agency Beta', 'agency', 'contact@testagencybeta.nl', 'https://testagencybeta.nl', 'Test agency for development'
WHERE NOT EXISTS (SELECT 1 FROM crm_companies WHERE name = 'Test Agency Beta');

INSERT INTO crm_companies (name, company_type, contact_email, website, notes)
SELECT 'Partner Organization', 'partner', 'info@partnerorg.nl', 'https://partnerorg.nl', 'Strategic partner'
WHERE NOT EXISTS (SELECT 1 FROM crm_companies WHERE name = 'Partner Organization');

-- Link professions to branches (optional - for testing hierarchy)
UPDATE professions SET branch_id = (SELECT id FROM branches WHERE name = 'IT & Technology' LIMIT 1) 
WHERE name IN ('Software Developer', 'Data Analyst');

UPDATE professions SET branch_id = (SELECT id FROM branches WHERE name = 'Healthcare' LIMIT 1) 
WHERE name = 'Nurse';

UPDATE professions SET branch_id = (SELECT id FROM branches WHERE name = 'Finance' LIMIT 1) 
WHERE name = 'Accountant';

UPDATE professions SET branch_id = (SELECT id FROM branches WHERE name = 'Logistics' LIMIT 1) 
WHERE name = 'Truck Driver';

UPDATE professions SET branch_id = (SELECT id FROM branches WHERE name = 'Education' LIMIT 1) 
WHERE name = 'Teacher';

-- Sample tags for candidates (uses existing Atomic CRM tags table)
-- Using WHERE NOT EXISTS since tags table doesn't have unique constraint on name
INSERT INTO tags (name, color)
SELECT 'Remote OK', '#10B981'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Remote OK');

INSERT INTO tags (name, color)
SELECT 'Urgent', '#EF4444'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Urgent');

INSERT INTO tags (name, color)
SELECT 'Senior', '#8B5CF6'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Senior');

INSERT INTO tags (name, color)
SELECT 'Junior', '#3B82F6'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Junior');

INSERT INTO tags (name, color)
SELECT 'Freelance', '#F59E0B'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Freelance');

INSERT INTO tags (name, color)
SELECT 'Full-time', '#06B6D4'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Full-time');

INSERT INTO tags (name, color)
SELECT 'Part-time', '#EC4899'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Part-time');

INSERT INTO tags (name, color)
SELECT 'Bilingual', '#22C55E'
WHERE NOT EXISTS (SELECT 1 FROM tags WHERE name = 'Bilingual');

-- =============================================
-- Sample Candidates (for testing)
-- =============================================

-- Note: These are test candidates with fake data
-- Using WHERE NOT EXISTS since candidates doesn't have unique constraint on email/phone
INSERT INTO candidates (first_name, last_name, email, phone, location_country, location_region, location_city, availability, rate_indication, source, notes)
SELECT 'Jan', 'de Vries', 'jan.devries@example.com', '+31612345678', 'Netherlands', 'Noord-Holland', 'Amsterdam', 'immediately', 75.00, 'LinkedIn', 'Experienced developer, looking for remote work'
WHERE NOT EXISTS (SELECT 1 FROM candidates WHERE email = 'jan.devries@example.com' OR phone = '+31612345678');

INSERT INTO candidates (first_name, last_name, email, phone, location_country, location_region, location_city, availability, rate_indication, source, notes)
SELECT 'Maria', 'Jansen', 'maria.jansen@example.com', '+31687654321', 'Netherlands', 'Zuid-Holland', 'Rotterdam', 'within_1_month', 45.00, 'Referral', 'Healthcare professional with 10 years experience'
WHERE NOT EXISTS (SELECT 1 FROM candidates WHERE email = 'maria.jansen@example.com' OR phone = '+31687654321');

INSERT INTO candidates (first_name, last_name, email, phone, location_country, location_region, location_city, availability, rate_indication, source, notes)
SELECT 'Pieter', 'van den Berg', 'pieter.vdberg@example.com', '+31698765432', 'Netherlands', 'Utrecht', 'Utrecht', 'within_3_months', 65.00, 'Website', 'Project manager, PMP certified'
WHERE NOT EXISTS (SELECT 1 FROM candidates WHERE email = 'pieter.vdberg@example.com' OR phone = '+31698765432');

INSERT INTO candidates (first_name, last_name, email, phone, location_country, location_region, location_city, availability, rate_indication, source, notes)
SELECT 'Sophie', 'Bakker', 'sophie.bakker@example.com', NULL, 'Netherlands', 'Noord-Brabant', 'Eindhoven', 'unknown', 55.00, 'LinkedIn', 'Data analyst with Python expertise'
WHERE NOT EXISTS (SELECT 1 FROM candidates WHERE email = 'sophie.bakker@example.com');

INSERT INTO candidates (first_name, last_name, email, phone, location_country, location_region, location_city, availability, rate_indication, source, notes)
SELECT 'Thomas', 'Visser', NULL, '+31676543210', 'Belgium', 'Antwerp', 'Antwerp', 'immediately', 40.00, 'Job Fair', 'Logistics specialist, CDL holder'
WHERE NOT EXISTS (SELECT 1 FROM candidates WHERE phone = '+31676543210');

-- =============================================
-- Link candidates to branches and professions
-- =============================================

-- Get candidate and taxonomy IDs for linking
DO $$
DECLARE
    v_jan_id UUID;
    v_maria_id UUID;
    v_pieter_id UUID;
    v_sophie_id UUID;
    v_thomas_id UUID;
    v_it_branch_id UUID;
    v_healthcare_branch_id UUID;
    v_logistics_branch_id UUID;
    v_developer_id UUID;
    v_nurse_id UUID;
    v_pm_id UUID;
    v_analyst_id UUID;
    v_driver_id UUID;
    v_new_lead_id UUID;
BEGIN
    -- Get candidate IDs
    SELECT id INTO v_jan_id FROM candidates WHERE email = 'jan.devries@example.com';
    SELECT id INTO v_maria_id FROM candidates WHERE email = 'maria.jansen@example.com';
    SELECT id INTO v_pieter_id FROM candidates WHERE email = 'pieter.vdberg@example.com';
    SELECT id INTO v_sophie_id FROM candidates WHERE email = 'sophie.bakker@example.com';
    SELECT id INTO v_thomas_id FROM candidates WHERE phone = '+31676543210';
    
    -- Get branch IDs
    SELECT id INTO v_it_branch_id FROM branches WHERE name = 'IT & Technology';
    SELECT id INTO v_healthcare_branch_id FROM branches WHERE name = 'Healthcare';
    SELECT id INTO v_logistics_branch_id FROM branches WHERE name = 'Logistics';
    
    -- Get profession IDs
    SELECT id INTO v_developer_id FROM professions WHERE name = 'Software Developer';
    SELECT id INTO v_nurse_id FROM professions WHERE name = 'Nurse';
    SELECT id INTO v_pm_id FROM professions WHERE name = 'Project Manager';
    SELECT id INTO v_analyst_id FROM professions WHERE name = 'Data Analyst';
    SELECT id INTO v_driver_id FROM professions WHERE name = 'Truck Driver';
    
    -- Get status ID
    SELECT id INTO v_new_lead_id FROM candidate_statuses WHERE name = 'New Lead';
    
    -- Link Jan (developer) to IT branch and developer profession
    IF v_jan_id IS NOT NULL AND v_it_branch_id IS NOT NULL THEN
        INSERT INTO candidate_branches (candidate_id, branch_id) VALUES (v_jan_id, v_it_branch_id) ON CONFLICT DO NOTHING;
    END IF;
    IF v_jan_id IS NOT NULL AND v_developer_id IS NOT NULL THEN
        INSERT INTO candidate_professions (candidate_id, profession_id, is_primary, years_experience) VALUES (v_jan_id, v_developer_id, true, 8) ON CONFLICT DO NOTHING;
    END IF;
    
    -- Link Maria (nurse) to Healthcare branch and nurse profession
    IF v_maria_id IS NOT NULL AND v_healthcare_branch_id IS NOT NULL THEN
        INSERT INTO candidate_branches (candidate_id, branch_id) VALUES (v_maria_id, v_healthcare_branch_id) ON CONFLICT DO NOTHING;
    END IF;
    IF v_maria_id IS NOT NULL AND v_nurse_id IS NOT NULL THEN
        INSERT INTO candidate_professions (candidate_id, profession_id, is_primary, years_experience) VALUES (v_maria_id, v_nurse_id, true, 10) ON CONFLICT DO NOTHING;
    END IF;
    
    -- Link Pieter (PM) to IT branch and PM profession
    IF v_pieter_id IS NOT NULL AND v_it_branch_id IS NOT NULL THEN
        INSERT INTO candidate_branches (candidate_id, branch_id) VALUES (v_pieter_id, v_it_branch_id) ON CONFLICT DO NOTHING;
    END IF;
    IF v_pieter_id IS NOT NULL AND v_pm_id IS NOT NULL THEN
        INSERT INTO candidate_professions (candidate_id, profession_id, is_primary, years_experience) VALUES (v_pieter_id, v_pm_id, true, 5) ON CONFLICT DO NOTHING;
    END IF;
    
    -- Link Sophie (analyst) to IT branch and analyst profession
    IF v_sophie_id IS NOT NULL AND v_it_branch_id IS NOT NULL THEN
        INSERT INTO candidate_branches (candidate_id, branch_id) VALUES (v_sophie_id, v_it_branch_id) ON CONFLICT DO NOTHING;
    END IF;
    IF v_sophie_id IS NOT NULL AND v_analyst_id IS NOT NULL THEN
        INSERT INTO candidate_professions (candidate_id, profession_id, is_primary, years_experience) VALUES (v_sophie_id, v_analyst_id, true, 3) ON CONFLICT DO NOTHING;
    END IF;
    
    -- Link Thomas (driver) to Logistics branch and driver profession
    IF v_thomas_id IS NOT NULL AND v_logistics_branch_id IS NOT NULL THEN
        INSERT INTO candidate_branches (candidate_id, branch_id) VALUES (v_thomas_id, v_logistics_branch_id) ON CONFLICT DO NOTHING;
    END IF;
    IF v_thomas_id IS NOT NULL AND v_driver_id IS NOT NULL THEN
        INSERT INTO candidate_professions (candidate_id, profession_id, is_primary, years_experience) VALUES (v_thomas_id, v_driver_id, true, 7) ON CONFLICT DO NOTHING;
    END IF;
    
    -- Add initial status for all candidates (only if they don't already have a status)
    IF v_new_lead_id IS NOT NULL THEN
        IF v_jan_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM candidate_status_history WHERE candidate_id = v_jan_id) THEN
            INSERT INTO candidate_status_history (candidate_id, status_id, notes) VALUES (v_jan_id, v_new_lead_id, 'Initial intake');
        END IF;
        IF v_maria_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM candidate_status_history WHERE candidate_id = v_maria_id) THEN
            INSERT INTO candidate_status_history (candidate_id, status_id, notes) VALUES (v_maria_id, v_new_lead_id, 'Initial intake');
        END IF;
        IF v_pieter_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM candidate_status_history WHERE candidate_id = v_pieter_id) THEN
            INSERT INTO candidate_status_history (candidate_id, status_id, notes) VALUES (v_pieter_id, v_new_lead_id, 'Initial intake');
        END IF;
        IF v_sophie_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM candidate_status_history WHERE candidate_id = v_sophie_id) THEN
            INSERT INTO candidate_status_history (candidate_id, status_id, notes) VALUES (v_sophie_id, v_new_lead_id, 'Initial intake');
        END IF;
        IF v_thomas_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM candidate_status_history WHERE candidate_id = v_thomas_id) THEN
            INSERT INTO candidate_status_history (candidate_id, status_id, notes) VALUES (v_thomas_id, v_new_lead_id, 'Initial intake');
        END IF;
    END IF;
END $$;
