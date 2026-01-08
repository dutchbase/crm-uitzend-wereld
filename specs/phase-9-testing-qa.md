# Phase 9: Testing & Quality Assurance

**Duration:** 1 week  
**Prerequisites:** All phases 1-8 complete  
**Dependencies:** All features must be implemented

## Objectives

1. Execute unit tests for all custom code
2. Perform integration testing across all systems
3. Conduct user acceptance testing with each role
4. Execute security testing and RLS validation
5. Perform performance testing with realistic data volumes
6. Create and execute test plan
7. Document all findings and resolutions

## Success Criteria

- [ ] 70%+ code coverage on unit tests
- [ ] All integration tests passing
- [ ] UAT completed with each user role
- [ ] Security audit passed
- [ ] Performance benchmarks met
- [ ] Zero critical bugs remaining
- [ ] Test report generated

---

## Overview of Testing Strategy

**Testing Pyramid:**
1. **Unit Tests** (base) - Individual functions and components
2. **Integration Tests** (middle) - Feature workflows
3. **UAT** (top) - Real-world scenarios
4. **Security Tests** (cross-cutting) - RLS, authentication, authorization
5. **Performance Tests** (cross-cutting) - Load and stress testing

---

## Step 9.1: Unit Testing

### Set Up Testing Framework

Atomic CRM uses Vitest (already configured).

**Verify setup:**
```bash
npm run test
```

### Create Unit Tests for Custom Code

#### Test Matching Function

`src/lib/matching.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { calculateMatchScore } from './matching';

describe('Matching Algorithm', () => {
  it('should return 100% for perfect match', () => {
    const vacancy = {
      branch_id: 'branch-1',
      profession_id: 'prof-1',
      location_country: 'Netherlands',
      location_region: 'Noord-Holland',
      min_rate: 50,
      max_rate: 80,
    };
    
    const candidate = {
      branches: ['branch-1'],
      professions: ['prof-1'],
      location_country: 'Netherlands',
      location_region: 'Noord-Holland',
      rate_indication: 65,
      availability: 'immediately',
    };
    
    const score = calculateMatchScore(vacancy, candidate);
    expect(score).toBeGreaterThan(95);
  });
  
  it('should return 0 for no required match', () => {
    const vacancy = {
      branch_id: 'branch-1',
      profession_id: 'prof-1',
    };
    
    const candidate = {
      branches: ['branch-2'],
      professions: ['prof-2'],
    };
    
    const score = calculateMatchScore(vacancy, candidate);
    expect(score).toBe(0);
  });
});
```

#### Test Redaction Logic

`src/lib/redaction.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { applyRedaction } from './redaction';

describe('Redaction Logic', () => {
  it('should redact sensitive fields for agency users', () => {
    const candidate = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@example.com',
      phone: '+31612345678',
      location_country: 'Netherlands',
    };
    
    const redacted = applyRedaction(candidate, 'agency_user', false);
    
    expect(redacted.first_name).toBe('*** REDACTED ***');
    expect(redacted.last_name).toMatch(/^D\*\*\*$/);
    expect(redacted.email).toBeNull();
    expect(redacted.phone).toBeNull();
    expect(redacted.location_country).toBe('Netherlands');
  });
  
  it('should not redact for internal users', () => {
    const candidate = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@example.com',
    };
    
    const redacted = applyRedaction(candidate, 'admin', false);
    
    expect(redacted.first_name).toBe('John');
    expect(redacted.last_name).toBe('Doe');
    expect(redacted.email).toBe('john@example.com');
  });
});
```

#### Test React Components

`src/components/candidates/CandidateTable.test.tsx`:

```typescript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CandidateTable } from './CandidateTable';

describe('CandidateTable', () => {
  it('should render candidates', () => {
    const candidates = [
      {
        id: '1',
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@example.com',
        availability: 'immediately',
      },
    ];
    
    render(<CandidateTable candidates={candidates} isLoading={false} />);
    
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('john@example.com')).toBeInTheDocument();
  });
  
  it('should show redacted data when is_redacted is true', () => {
    const candidates = [
      {
        id: '1',
        first_name: '*** REDACTED ***',
        last_name: 'D***',
        email: null,
        is_redacted: true,
      },
    ];
    
    render(<CandidateTable candidates={candidates} isLoading={false} />);
    
    expect(screen.getByText('*** REDACTED ***')).toBeInTheDocument();
    expect(screen.getByText('***')).toBeInTheDocument();
  });
});
```

### Run Tests and Check Coverage

```bash
# Run all tests
npm run test

# Run tests with coverage
npm run test -- --coverage

# Target: 70%+ coverage
```

**Coverage Report Review:**
- Identify uncovered code
- Write tests for critical paths
- Prioritize high-risk areas (auth, permissions, matching)

---

## Step 9.2: Integration Testing

### Test Database Operations

#### RLS Policy Integration Test

`tests/integration/rls-policies.test.ts`:

```typescript
import { describe, it, expect, beforeAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;

describe('RLS Policies Integration', () => {
  let adminClient, agencyClient;
  
  beforeAll(async () => {
    // Create clients with different user tokens
    adminClient = createClient(supabaseUrl, '[admin-user-token]');
    agencyClient = createClient(supabaseUrl, '[agency-user-token]');
  });
  
  it('admin should see all candidates', async () => {
    const { data, error } = await adminClient
      .from('candidates')
      .select('*');
    
    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(data.length).toBeGreaterThan(0);
  });
  
  it('agency user should only see permitted candidates', async () => {
    const { data, error } = await agencyClient
      .from('candidates')
      .select('*');
    
    expect(error).toBeNull();
    expect(data).toBeDefined();
    
    // Verify all returned candidates are in agency's allowed branches
    for (const candidate of data) {
      // Check candidate_branches match company's allowed_branches
      // (implementation depends on your test data setup)
    }
  });
  
  it('agency user cannot create candidates', async () => {
    const { error } = await agencyClient
      .from('candidates')
      .insert({ first_name: 'Test', last_name: 'User', email: 'test@example.com' });
    
    expect(error).not.toBeNull();
    expect(error.code).toBe('42501'); // Insufficient privilege
  });
});
```

#### Matching Integration Test

`tests/integration/matching.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

describe('Matching Function Integration', () => {
  it('should return matched candidates for vacancy', async () => {
    // Create test vacancy
    const { data: vacancy } = await supabase
      .from('vacancies')
      .insert({
        company_id: '[test-company-id]',
        title: 'Test Vacancy',
        branch_id: '[it-branch-id]',
        profession_id: '[developer-profession-id]',
        status: 'open',
      })
      .select()
      .single();
    
    // Run matching
    const { data: matches, error } = await supabase
      .rpc('match_candidates_to_vacancy', {
        vacancy_uuid: vacancy.id,
        limit_results: 10,
      });
    
    expect(error).toBeNull();
    expect(matches).toBeDefined();
    expect(matches.length).toBeGreaterThan(0);
    
    // Verify scores are within valid range
    for (const match of matches) {
      expect(match.match_score).toBeGreaterThanOrEqual(0);
      expect(match.match_score).toBeLessThanOrEqual(100);
    }
    
    // Verify results are sorted by score
    for (let i = 0; i < matches.length - 1; i++) {
      expect(matches[i].match_score).toBeGreaterThanOrEqual(matches[i + 1].match_score);
    }
    
    // Cleanup
    await supabase.from('vacancies').delete().eq('id', vacancy.id);
  });
});
```

#### Webhook Integration Test

`tests/integration/webhooks.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

describe('Webhook Integration', () => {
  it('should trigger candidate-created webhook', async () => {
    // This test requires n8n to be running and listening
    
    const supabase = createClient(
      process.env.VITE_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    // Create candidate
    const { data: candidate } = await supabase
      .from('candidates')
      .insert({
        first_name: 'Webhook',
        last_name: 'Test',
        email: 'webhook-test@example.com',
      })
      .select()
      .single();
    
    // Wait for webhook processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Verify webhook log entry (if you're logging webhooks)
    const { data: logs } = await supabase
      .from('webhook_logs')
      .select('*')
      .eq('webhook_name', 'candidate-created')
      .order('created_at', { ascending: false })
      .limit(1);
    
    expect(logs).toBeDefined();
    expect(logs[0].status).toBe('success');
    
    // Cleanup
    await supabase.from('candidates').delete().eq('id', candidate.id);
  });
});
```

---

## Step 9.3: User Acceptance Testing (UAT)

### Create UAT Test Plan

`tests/uat/test-plan.md`:

```markdown
# User Acceptance Test Plan

## Test Environment
- URL: https://staging.atomic-crm.vercel.app
- Database: Supabase staging project
- Test Data: Populated via seed scripts

## Test Users

| Role                | Email                      | Password      |
|---------------------|----------------------------|---------------|
| Admin               | admin@test.nl              | [secure-pwd]  |
| Internal Recruiter  | recruiter@test.nl          | [secure-pwd]  |
| Call Agent          | callagent@test.nl          | [secure-pwd]  |
| Agency User         | agency@test.nl             | [secure-pwd]  |
| Read-only           | readonly@test.nl           | [secure-pwd]  |

## Test Scenarios

### Scenario 1: Candidate Management (Internal Recruiter)
**User:** Internal Recruiter  
**Steps:**
1. Log in
2. Navigate to Candidates
3. Click "Add Candidate"
4. Fill in candidate details
5. Add branches, professions, tags
6. Save candidate
7. Verify candidate appears in list
8. View candidate detail
9. Log a call activity
10. Update candidate information
11. Export candidates to CSV

**Expected Results:**
- All operations successful
- Data persists correctly
- Activity logged in timeline
- CSV export contains candidate

**Pass/Fail:** _______

---

### Scenario 2: Redacted Candidate View (Agency User)
**User:** Agency User  
**Steps:**
1. Log in
2. Navigate to Candidates
3. View candidate list
4. Verify only permitted candidates shown (in allowed branches)
5. View candidate detail
6. Verify sensitive data is redacted (email, phone, etc.)
7. Request unlock for candidate
8. Verify request recorded

**Expected Results:**
- Only permitted candidates visible
- Redacted data shows "*** REDACTED ***"
- Unlock request created
- Admin notified

**Pass/Fail:** _______

---

### Scenario 3: Candidate Unlock (Admin)
**User:** Admin  
**Steps:**
1. Log in as Admin
2. Receive unlock request notification (email or in-app)
3. Navigate to unlock request
4. Review candidate and agency details
5. Approve unlock
6. Verify candidate visibility updated to 'shared'
7. Log in as Agency User
8. Verify full candidate data now visible

**Expected Results:**
- Unlock request visible to admin
- Approval updates visibility
- Agency can now see full data
- Unlock logged in audit trail

**Pass/Fail:** _______

---

### Scenario 4: Vacancy Matching (Internal Recruiter)
**User:** Internal Recruiter  
**Steps:**
1. Log in
2. Navigate to Vacancies
3. Create new vacancy
4. Fill in branch, profession, location, rate range
5. Save vacancy
6. Click "Run Matching"
7. Review matched candidates
8. Verify scores and breakdown
9. Export matches to CSV
10. Select top candidate

**Expected Results:**
- Vacancy created
- Matching returns relevant candidates
- Scores accurate (90%+ for perfect match)
- Export successful
- Selection recorded

**Pass/Fail:** _______

---

### Scenario 5: Activity Logging (Call Agent)
**User:** Call Agent  
**Steps:**
1. Log in
2. Navigate to Candidates
3. Select a candidate
4. Log call activity
5. Enter call notes and outcome
6. Save activity
7. Verify activity appears in timeline
8. Try to unlock candidate (should fail)
9. Try to delete candidate (should fail)

**Expected Results:**
- Call logged successfully
- Activity visible in timeline
- Unlock fails (insufficient permissions)
- Delete fails (insufficient permissions)

**Pass/Fail:** _______

---

### Scenario 6: GDPR Data Export (Admin)
**User:** Admin  
**Steps:**
1. Log in
2. Navigate to Candidate detail
3. Click "GDPR Export"
4. Download JSON file
5. Verify all data included:
   - Candidate details
   - Activities
   - Visibility records
   - Branches/professions/tags
   - Status history

**Expected Results:**
- JSON export downloads
- All data present
- Format is machine-readable
- Export logged in audit trail

**Pass/Fail:** _______

---

### Scenario 7: Hard Delete (Admin)
**User:** Admin  
**Steps:**
1. Log in
2. Navigate to Candidate
3. Initiate hard delete
4. Enter deletion reason
5. Type "DELETE" to confirm
6. Confirm deletion
7. Verify candidate removed from database
8. Verify all related data removed
9. Verify deletion logged

**Expected Results:**
- Deletion requires reason
- Confirmation required
- All data removed (candidate, activities, relationships)
- Deletion audit log created
- Cannot be undone

**Pass/Fail:** _______

---

## Summary

**Total Scenarios:** 7  
**Passed:** _______  
**Failed:** _______  
**Pass Rate:** _______  

**Critical Issues Found:** _______  
**Action Items:** _______
```

### Execute UAT

1. Schedule sessions with test users
2. Provide test accounts and environment
3. Walk through scenarios
4. Document results
5. Log all issues found
6. Prioritize and fix issues
7. Re-test failed scenarios

---

## Step 9.4: Security Testing

### Security Test Checklist

#### Authentication & Authorization

- [ ] **Test 1:** Cannot access CRM without login
- [ ] **Test 2:** Session expires after timeout
- [ ] **Test 3:** Invalid credentials rejected
- [ ] **Test 4:** Password complexity requirements enforced
- [ ] **Test 5:** MFA works (if enabled)

#### RLS Policy Validation

- [ ] **Test 6:** Admin can see all candidates
- [ ] **Test 7:** Internal recruiter can see all candidates
- [ ] **Test 8:** Call agent can see all candidates
- [ ] **Test 9:** Agency user sees only permitted candidates
- [ ] **Test 10:** Read-only user cannot modify data
- [ ] **Test 11:** Agency user cannot see candidates outside allowed branches
- [ ] **Test 12:** Direct database access respects RLS (test via SQL)

#### Data Protection

- [ ] **Test 13:** Redaction works correctly for agency users
- [ ] **Test 14:** Unlock requires admin approval
- [ ] **Test 15:** Sensitive data not exposed in API responses
- [ ] **Test 16:** SQL injection attempts blocked
- [ ] **Test 17:** XSS attempts sanitized

#### Audit Trail

- [ ] **Test 18:** All data modifications logged
- [ ] **Test 19:** Audit log includes user ID and timestamp
- [ ] **Test 20:** Audit log cannot be tampered with

### Penetration Testing (Optional)

**Tools:**
- OWASP ZAP for web application scanning
- SQL Map for SQL injection testing
- Burp Suite for manual testing

**Note:** Consider hiring professional penetration testers for production.

---

## Step 9.5: Performance Testing

### Performance Test Plan

#### Load Testing

**Tool:** Apache JMeter or k6

**Scenarios:**
1. **Candidate List:** 100 concurrent users loading candidate list
2. **Matching:** 50 concurrent matching operations
3. **Database Queries:** 1000 queries/second
4. **API Calls:** 500 requests/second

**Acceptance Criteria:**
- Page load time < 2 seconds
- API response time < 500ms (95th percentile)
- Matching completes < 5 seconds
- No errors under load

#### Stress Testing

**Scenario:** Gradually increase load until system breaks

**Goal:** Identify maximum capacity

**Steps:**
1. Start with baseline load (10 users)
2. Increase by 10 users every 5 minutes
3. Monitor response times and error rates
4. Stop when error rate > 1% or response time > 5s
5. Record maximum capacity

#### Data Volume Testing

**Test with realistic data volumes:**
- 10,000 candidates
- 500 vacancies
- 100 companies
- 50,000 activities

**Queries to test:**
- Candidate list with filters (should complete < 1s)
- Matching algorithm (should complete < 5s)
- Activity timeline (should load < 500ms)
- Full-text search (should complete < 1s)

### Performance Monitoring

**Tools:**
- Supabase Dashboard (query performance)
- Vercel Analytics (frontend performance)
- Chrome DevTools (network timing)

**Metrics to track:**
- Time to First Byte (TTFB)
- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Total Blocking Time (TBT)
- Cumulative Layout Shift (CLS)

**Targets (Core Web Vitals):**
- LCP < 2.5s
- FID < 100ms
- CLS < 0.1

---

## Step 9.6: Test Reporting

### Create Test Report

`tests/reports/phase-9-test-report.md`:

```markdown
# Phase 9 Test Report

**Date:** [Date]  
**Environment:** Staging  
**Tester:** [Name]

## Executive Summary

- **Total Tests:** [Count]
- **Passed:** [Count]
- **Failed:** [Count]
- **Pass Rate:** [Percentage]

## Test Results by Category

### Unit Tests
- **Coverage:** 75%
- **Tests Passed:** 120/125
- **Failed Tests:** 5 (all non-critical)

### Integration Tests
- **Passed:** 18/20
- **Failed:** 2 (webhook timeout, matching edge case)

### UAT
- **Scenarios Passed:** 6/7
- **Failed:** 1 (Agency user couldn't request unlock - fixed)

### Security Tests
- **Critical Issues:** 0
- **High Issues:** 0
- **Medium Issues:** 2 (session timeout too long, rate limiting missing)
- **Low Issues:** 3

### Performance Tests
- **Load Test:** PASS (100 concurrent users, avg response time 350ms)
- **Stress Test:** Max capacity 250 concurrent users
- **Data Volume:** PASS (10k candidates, queries < 1s)

## Issues Found

### Critical (P0)
None

### High (P1)
None

### Medium (P2)
1. Session timeout set to 24 hours (should be 8 hours)
2. No rate limiting on matching API (DoS risk)

### Low (P3)
1. Minor UI glitch on mobile (candidate name truncated)
2. Export CSV filename doesn't include timestamp
3. Activity timeline pagination missing

## Recommendations

1. Reduce session timeout to 8 hours
2. Implement rate limiting (10 requests/minute per user)
3. Fix mobile UI issue
4. Add timestamp to export filenames
5. Implement pagination for activity timeline

## Sign-Off

**Testing Complete:** [Yes/No]  
**Ready for Production:** [Yes/No]  
**Approval:** [Name, Date]
```

---

## Deliverables Checklist

- [ ] Unit tests written (70%+ coverage)
- [ ] Integration tests executed
- [ ] UAT completed with all roles
- [ ] Security tests passed
- [ ] Performance benchmarks met
- [ ] Test report generated
- [ ] All P0/P1 issues resolved
- [ ] Sign-off obtained

---

## Next Phase

Once Phase 9 is complete, proceed to **Phase 10: Deployment & Documentation**.

**Handoff Requirements:**
- All critical bugs fixed
- Test report approved
- System ready for production deployment
