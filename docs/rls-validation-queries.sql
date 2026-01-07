-- =============================================
-- RLS VALIDATION QUERIES
-- Run these queries as different users to validate policies
-- =============================================

-- ===========================================
-- STEP 1: CREATE TEST USERS IN SUPABASE AUTH
-- ===========================================
-- Go to Supabase Dashboard > Authentication > Users
-- Create users with these emails:
--   admin@test.nl
--   recruiter@test.nl
--   callagent@test.nl
--   agency@test.nl
--   readonly@test.nl
-- Note the user_id (UUID) for each

-- ===========================================
-- STEP 2: GET A TEST COMPANY ID
-- ===========================================
SELECT id, name, allowed_branches FROM crm_companies LIMIT 3;

-- ===========================================
-- STEP 3: ASSIGN ROLES
-- Replace UUIDs with actual user IDs from Supabase Auth
-- ===========================================

-- Admin (no company)
-- INSERT INTO user_roles (user_id, role, company_id) VALUES
-- ('[admin-user-uuid]', 'admin', NULL);

-- Internal Recruiter (no company)
-- INSERT INTO user_roles (user_id, role, company_id) VALUES
-- ('[recruiter-user-uuid]', 'internal_recruiter', NULL);

-- Call Agent (no company)
-- INSERT INTO user_roles (user_id, role, company_id) VALUES
-- ('[callagent-user-uuid]', 'call_agent', NULL);

-- Agency User (with company)
-- INSERT INTO user_roles (user_id, role, company_id) VALUES
-- ('[agency-user-uuid]', 'agency_user', '[company-uuid]');

-- Read-only (optional company)
-- INSERT INTO user_roles (user_id, role, company_id) VALUES
-- ('[readonly-user-uuid]', 'read_only', NULL);


-- ===========================================
-- STEP 4: VALIDATION QUERIES
-- Login as each user via Supabase client and run these
-- ===========================================

-- ---- AS ADMIN ----
-- Expected: All candidates visible
SELECT COUNT(*) AS admin_candidate_count FROM candidates;

-- Expected: Can insert
INSERT INTO candidates (first_name, last_name, email) 
VALUES ('Admin', 'Test', 'admin-test@example.com')
RETURNING id;

-- Expected: Can update
UPDATE candidates SET notes = 'Admin updated' WHERE email = 'admin-test@example.com';

-- Expected: Can delete (soft)
UPDATE candidates SET deleted_at = now() WHERE email = 'admin-test@example.com';


-- ---- AS INTERNAL RECRUITER ----
-- Expected: All non-deleted candidates visible
SELECT COUNT(*) AS recruiter_candidate_count FROM candidates WHERE deleted_at IS NULL;

-- Expected: Can insert
INSERT INTO candidates (first_name, last_name) VALUES ('Recruiter', 'Test')
RETURNING id;

-- Expected: Can update
UPDATE candidates SET notes = 'Recruiter updated' WHERE first_name = 'Recruiter';


-- ---- AS CALL AGENT ----
-- Expected: All non-deleted candidates visible
SELECT COUNT(*) AS callagent_candidate_count FROM candidates WHERE deleted_at IS NULL;

-- Expected: Can update
UPDATE candidates SET notes = 'Call agent updated' WHERE first_name = 'Recruiter';

-- Expected: FAILS - Cannot insert
-- INSERT INTO candidates (first_name, last_name) VALUES ('CallAgent', 'Test');


-- ---- AS AGENCY USER ----
-- Expected: Only candidates in allowed branches or shared with company
SELECT COUNT(*) AS agency_candidate_count FROM candidates;

-- Expected: Redacted data for non-shared candidates
SELECT * FROM get_candidate_with_redaction('[candidate-uuid]');

-- Expected: Can create own vacancy
INSERT INTO vacancies (company_id, title) 
VALUES ('[own-company-uuid]', 'Agency Test Vacancy')
RETURNING id;

-- Expected: FAILS - Cannot create vacancy for other company
-- INSERT INTO vacancies (company_id, title) 
-- VALUES ('[other-company-uuid]', 'Should Fail');

-- Expected: Can view own company only
SELECT * FROM crm_companies;


-- ---- AS READ-ONLY ----
-- Expected: Can view (limited for agency, all for internal)
SELECT COUNT(*) AS readonly_candidate_count FROM candidates;

-- Expected: FAILS - Cannot insert
-- INSERT INTO candidates (first_name, last_name) VALUES ('Readonly', 'Test');

-- Expected: FAILS - Cannot update
-- UPDATE candidates SET notes = 'Should fail';


-- ===========================================
-- STEP 5: VERIFY HELPER FUNCTIONS
-- ===========================================

-- Should return current user's role
SELECT get_user_role();

-- Should return current user's company (NULL for internal)
SELECT get_user_company();

-- Should return true/false
SELECT is_admin();
SELECT is_internal_user();
SELECT is_internal_or_call_agent();


-- ===========================================
-- STEP 6: CHECK POLICY COUNT
-- ===========================================
SELECT 
  tablename,
  COUNT(*) AS policy_count
FROM pg_policies 
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;


-- ===========================================
-- STEP 7: CLEANUP TEST DATA
-- ===========================================
-- DELETE FROM candidates WHERE email LIKE '%test@example.com';
-- DELETE FROM vacancies WHERE title LIKE '%Test%';
