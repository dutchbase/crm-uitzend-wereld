# Database Schema Documentation

## Overview

This document describes the custom schema extensions for the Atomic CRM recruitment platform. These extensions add candidate management, vacancy tracking, agency collaboration, and data redaction capabilities.

## Architecture Decision

We **extend** Atomic CRM rather than modifying its core tables. This approach:
- Preserves ability to pull upstream updates
- Isolates custom logic
- Maintains clean separation

### Atomic CRM Tables (Unchanged)
- `contacts` - Original contact management
- `companies` - Original company records
- `deals` - Commercial agreements (extended with custom fields)
- `tags` - Tagging system (reused for candidates)
- `sales` - Sales team/users
- `tasks` - Task management

### Custom Tables (New)
- `candidates` - Job seekers/leads
- `crm_companies` - Recruitment agencies and partners
- `vacancies` - Job postings from agencies
- `branches` - Industry taxonomy
- `professions` - Job role taxonomy
- `candidate_statuses` - Status workflow taxonomy
- `candidate_branches` - Many-to-many: candidates to branches
- `candidate_professions` - Many-to-many: candidates to professions
- `candidate_tags` - Many-to-many: candidates to tags
- `candidate_status_history` - Status change timeline
- `candidate_visibility` - Redaction and sharing control
- `crm_activities` - Extended activity tracking

---

## Table Definitions

### candidates

Core table for job seekers/leads.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| first_name | TEXT | NO | - | Candidate first name |
| last_name | TEXT | NO | - | Candidate last name |
| email | TEXT | YES | - | Email address |
| phone | TEXT | YES | - | Phone number |
| location_country | TEXT | YES | - | Country of residence |
| location_region | TEXT | YES | - | Region/province |
| location_city | TEXT | YES | - | City |
| linkedin_url | TEXT | YES | - | LinkedIn profile URL |
| cv_url | TEXT | YES | - | CV file URL (Supabase Storage) |
| availability | ENUM | YES | 'unknown' | Availability status |
| rate_indication | NUMERIC(10,2) | YES | - | Expected hourly rate (EUR) |
| source | TEXT | YES | - | Lead source |
| notes | TEXT | YES | - | Internal notes |
| is_active | BOOLEAN | YES | true | Active flag |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| updated_at | TIMESTAMPTZ | YES | now() | Last update timestamp |
| deleted_at | TIMESTAMPTZ | YES | - | Soft delete timestamp |

**Constraints:**
- `email_or_phone_required`: Either email or phone must be provided

**Availability Values:**
- `immediately` - Available now
- `within_1_month` - Available within 1 month
- `within_3_months` - Available within 3 months
- `not_available` - Not currently available
- `unknown` - Availability unknown

**Indexes:**
- Email lookup
- Phone lookup
- Country/region filtering
- Availability filtering
- Active status
- Soft delete partial index
- Full-text search on names

---

### crm_companies

Recruitment agencies and partners. Named `crm_companies` to avoid conflict with Atomic CRM's `companies` table.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| name | TEXT | NO | - | Company name |
| company_type | ENUM | NO | 'agency' | Type of company |
| allowed_branches | UUID[] | YES | '{}' | Branches agency can access |
| allowed_professions | UUID[] | YES | '{}' | Professions agency can access |
| contact_email | TEXT | YES | - | Contact email |
| contact_phone | TEXT | YES | - | Contact phone |
| website | TEXT | YES | - | Company website |
| notes | TEXT | YES | - | Internal notes |
| is_active | BOOLEAN | YES | true | Active flag |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| updated_at | TIMESTAMPTZ | YES | now() | Last update timestamp |

**Company Types:**
- `agency` - External recruitment agency
- `partner` - Partner organization
- `internal` - Internet Nederland (owner)

---

### vacancies

Job postings from recruitment agencies.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| company_id | UUID | NO | - | Owning agency (FK) |
| title | TEXT | NO | - | Job title |
| description | TEXT | YES | - | Job description |
| branch_id | UUID | YES | - | Industry branch (FK) |
| profession_id | UUID | YES | - | Job profession (FK) |
| location_country | TEXT | YES | - | Work location country |
| location_region | TEXT | YES | - | Work location region |
| location_city | TEXT | YES | - | Work location city |
| is_remote | BOOLEAN | YES | false | Remote work allowed |
| required_count | INTEGER | YES | 1 | Number of positions |
| min_rate | NUMERIC(10,2) | YES | - | Minimum hourly rate |
| max_rate | NUMERIC(10,2) | YES | - | Maximum hourly rate |
| start_date | DATE | YES | - | Expected start date |
| end_date | DATE | YES | - | Expected end date |
| application_deadline | DATE | YES | - | Application deadline |
| status | ENUM | YES | 'open' | Vacancy status |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| updated_at | TIMESTAMPTZ | YES | now() | Last update timestamp |
| closed_at | TIMESTAMPTZ | YES | - | Closure timestamp |

**Status Values:**
- `open` - Accepting candidates
- `paused` - Temporarily not accepting
- `closed` - Successfully filled
- `cancelled` - Cancelled before filling

---

### branches

Industry sector taxonomy.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| name | TEXT | NO | - | Branch name (unique) |
| description | TEXT | YES | - | Branch description |
| parent_id | UUID | YES | - | Parent branch for hierarchy |
| is_active | BOOLEAN | YES | true | Active flag |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| updated_at | TIMESTAMPTZ | YES | now() | Last update timestamp |

---

### professions

Job role taxonomy.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| name | TEXT | NO | - | Profession name (unique) |
| description | TEXT | YES | - | Profession description |
| branch_id | UUID | YES | - | Related industry branch |
| is_active | BOOLEAN | YES | true | Active flag |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| updated_at | TIMESTAMPTZ | YES | now() | Last update timestamp |

---

### candidate_statuses

Status workflow taxonomy.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| name | TEXT | NO | - | Status name (unique) |
| description | TEXT | YES | - | Status description |
| color | TEXT | YES | - | Hex color for UI |
| sort_order | INTEGER | YES | 0 | Display order |
| is_active | BOOLEAN | YES | true | Active flag |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| updated_at | TIMESTAMPTZ | YES | now() | Last update timestamp |

---

### candidate_visibility

Controls data redaction and sharing with agencies.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| candidate_id | UUID | NO | - | Candidate (FK) |
| company_id | UUID | NO | - | Agency (FK) |
| visibility_level | ENUM | NO | 'redacted' | Visibility level |
| unlocked_at | TIMESTAMPTZ | YES | - | When unlocked |
| unlocked_by | UUID | YES | - | Who unlocked |
| unlock_reason | TEXT | YES | - | Reason for unlock |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| updated_at | TIMESTAMPTZ | YES | now() | Last update timestamp |

**Visibility Levels:**
- `redacted` - Agency sees anonymized data
- `shared` - Agency sees full data (after unlock)

**Constraints:**
- UNIQUE on (candidate_id, company_id)

---

### crm_activities

Extended activity tracking with polymorphic entity support.

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | UUID | NO | gen_random_uuid() | Primary key |
| entity_type | ENUM | NO | - | Type of related entity |
| entity_id | UUID | NO | - | ID of related entity |
| activity_type | ENUM | NO | - | Type of activity |
| summary | TEXT | NO | - | Activity summary |
| description | TEXT | YES | - | Detailed description |
| metadata | JSONB | YES | '{}' | Flexible data storage |
| created_by | UUID | YES | - | User who created |
| assigned_to | UUID | YES | - | Assigned user |
| created_at | TIMESTAMPTZ | YES | now() | Creation timestamp |
| due_date | TIMESTAMPTZ | YES | - | Due date (for tasks) |
| completed_at | TIMESTAMPTZ | YES | - | Completion timestamp |

**Entity Types:**
- `candidate`
- `vacancy`
- `deal`
- `company`

**Activity Types:**
- `call` - Phone call
- `email` - Email communication
- `note` - Internal note
- `status_change` - Status change
- `meeting` - Meeting
- `task` - Task
- `unlock_request` - Request to unlock candidate
- `unlock_granted` - Unlock approved

---

### deals (Extended)

The existing Atomic CRM `deals` table is extended with custom fields.

**New Columns:**

| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| order_number | TEXT | YES | - | Order/contract number |
| hourly_rate | NUMERIC(10,2) | YES | - | Contracted hourly rate |
| hours_per_week | INTEGER | YES | - | Contracted hours/week |
| start_date | DATE | YES | - | Contract start date |
| end_date | DATE | YES | - | Contract end date |
| invoice_reference | TEXT | YES | - | Invoice reference |
| payment_status | TEXT | YES | - | Payment status |

---

## Junction Tables

### candidate_branches
Links candidates to industry branches (many-to-many).

| Column | Type | Description |
|--------|------|-------------|
| candidate_id | UUID | Candidate (FK, PK) |
| branch_id | UUID | Branch (FK, PK) |
| created_at | TIMESTAMPTZ | Creation timestamp |

### candidate_professions
Links candidates to professions with experience data.

| Column | Type | Description |
|--------|------|-------------|
| candidate_id | UUID | Candidate (FK, PK) |
| profession_id | UUID | Profession (FK, PK) |
| years_experience | INTEGER | Years of experience |
| is_primary | BOOLEAN | Primary profession flag |
| created_at | TIMESTAMPTZ | Creation timestamp |

### candidate_tags
Links candidates to tags (reuses Atomic CRM tags).

| Column | Type | Description |
|--------|------|-------------|
| candidate_id | UUID | Candidate (FK, PK) |
| tag_id | BIGINT | Tag (FK, PK) - uses Atomic CRM tags |
| created_at | TIMESTAMPTZ | Creation timestamp |

### candidate_status_history
Timeline of status changes for candidates.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| candidate_id | UUID | Candidate (FK) |
| status_id | UUID | Status (FK) |
| changed_by | UUID | User who changed |
| notes | TEXT | Change notes |
| created_at | TIMESTAMPTZ | Change timestamp |

---

## Database Views

### candidates_redacted
Anonymized candidate data for agency users.

**Redacted fields:**
- `first_name` → "*** REDACTED ***"
- `last_name` → First initial + "***"
- `email` → NULL
- `phone` → NULL
- `location_city` → NULL
- `linkedin_url` → NULL
- `cv_url` → NULL

**Visible fields:**
- `location_country`
- `location_region`
- `availability`
- `rate_indication`
- `created_at`
- `updated_at`
- `is_active`

### candidates_with_status
Candidates with their current status from status history.

**Additional fields:**
- `current_status` - Current status name
- `status_color` - Status color
- `status_changed_at` - When status changed

### candidates_full
Complete candidate profile with all relationships.

**Additional fields:**
- `branches` - Array of branch names
- `professions` - Array of profession names
- `tags` - Array of tag names
- `current_status` - Current status name

---

## Soft Delete Pattern

Candidates use the `deleted_at` field for soft delete:

```sql
-- All queries should filter:
WHERE deleted_at IS NULL

-- To soft delete:
UPDATE candidates SET deleted_at = now() WHERE id = '...';

-- Views automatically filter soft-deleted records
```

---

## Indexes

### Performance Indexes

| Table | Index | Type | Columns |
|-------|-------|------|---------|
| candidates | idx_candidates_email | BTREE | email |
| candidates | idx_candidates_phone | BTREE | phone |
| candidates | idx_candidates_country | BTREE | location_country |
| candidates | idx_candidates_availability | BTREE | availability |
| candidates | idx_candidates_deleted | BTREE (partial) | deleted_at WHERE NULL |
| candidates | idx_candidates_name_search | GIN | full-text on names |
| crm_companies | idx_crm_companies_allowed_branches | GIN | allowed_branches |
| crm_companies | idx_crm_companies_allowed_professions | GIN | allowed_professions |
| vacancies | idx_vacancies_company | BTREE | company_id |
| vacancies | idx_vacancies_status | BTREE | status |
| crm_activities | idx_crm_activities_entity | BTREE | entity_type, entity_id |
| crm_activities | idx_crm_activities_metadata | GIN | metadata |

---

## Row Level Security

RLS is enabled on all custom tables. Policies will be defined in Phase 3.

**Tables with RLS:**
- branches
- professions
- candidate_statuses
- crm_companies
- candidates
- candidate_branches
- candidate_professions
- candidate_status_history
- candidate_tags
- candidate_visibility
- vacancies
- crm_activities

---

## Migration History

| Migration | Description |
|-----------|-------------|
| 20260102150139_custom_schema_initial.sql | Phase 2 custom schema extensions |

---

## Related Documentation

- [ER Diagram](./er-diagram.md) - Visual schema relationships
- [Phase 2 Development Plan](../dev-plans/phase-2-database-schema.md) - Implementation plan
- [Phase 3 RLS Policies](../dev-plans/phase-3-row-level-security.md) - Security policies
