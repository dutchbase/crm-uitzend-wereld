# Candidate Branch and Profession Feature

## Overview

The candidate branch and profession feature allows users to associate candidates with industry branches (e.g., "IT & Technology", "Healthcare") and specific professions (e.g., "Software Developer", "Nurse"). This enables filtering, matching, and organizing candidates based on their industry and role preferences.

**Implementation Date:** January 2026  
**Status:** Active in Development

---

## Architecture

### Database Structure

The feature uses junction tables to implement many-to-many relationships:

- **`candidate_branches`** - Links candidates to industry branches
  - Primary key: `(candidate_id, branch_id)`
  - Foreign keys: `candidate_id` → `candidates.id`, `branch_id` → `branches.id`
  
- **`candidate_professions`** - Links candidates to professions
  - Primary key: `(candidate_id, profession_id)`
  - Foreign keys: `candidate_id` → `candidates.id`, `profession_id` → `professions.id`
  - Additional fields: `years_experience`, `is_primary`

### Data Flow

```mermaid
flowchart TD
    A[User selects branches/professions] --> B[CandidateInputs component]
    B --> C[React Hook Form setValue]
    C --> D[Form submission]
    D --> E[dataProvider.create/update]
    E --> F[beforeCreate/beforeUpdate]
    F --> G[Extract branch_ids/profession_ids]
    G --> H[Store in params.meta]
    H --> I[Base provider creates/updates candidate]
    I --> J[afterCreate/afterUpdate]
    J --> K[Read meta from response]
    K --> L[DELETE old junction records]
    L --> M[INSERT new junction records]
```

---

## Implementation Details

### Frontend Components

**Location:** `atomic-crm/src/components/atomic-crm/candidates/CandidateInputs.tsx`

#### BranchMultiSelect Component

- Uses `useInput({ source: "branch_ids" })` to manage form state
- Displays checkboxes for all active branches
- Handles toggle events with `form.setValue("branch_ids", newIds, { shouldDirty: true })`
- Ensures field is marked as dirty for React Hook Form tracking

#### ProfessionMultiSelect Component

- Uses `useInput({ source: "profession_ids" })` to manage form state
- Filters professions based on selected branches
- Automatically removes invalid professions when their branch is deselected
- Handles toggle events with `form.setValue("profession_ids", newIds, { shouldDirty: true })`

### Data Provider Lifecycle Callbacks

**Location:** `atomic-crm/src/components/atomic-crm/providers/supabase/dataProvider.ts`

#### beforeCreate / beforeUpdate

Extracts `branch_ids` and `profession_ids` from form data and stores them in `params.meta`:

```typescript
beforeCreate: async (params) => {
  const { branch_ids, profession_ids, ...candidateData } = params.data;
  
  return {
    ...params,
    data: candidateData, // Cleaned data without junction IDs
    meta: {
      ...params.meta,
      branch_ids: Array.isArray(branch_ids) ? branch_ids : [],
      profession_ids: Array.isArray(profession_ids) ? profession_ids : [],
    },
  };
}
```

#### create / update Methods

Preserves the `meta` object and attaches it to the response:

```typescript
async create(resource: string, params: CreateParams) {
  if (resource === "candidates") {
    const meta = params.meta;
    const response = await baseDataProvider.create("candidates", params);
    
    if (meta) {
      (response as any).meta = meta;
      if (response.data) {
        response.data = { ...response.data, _meta: meta };
      }
    }
    
    return response;
  }
  // ...
}
```

**Important:** React Admin's `withLifecycleCallbacks` doesn't automatically pass modified `params.meta` to `afterCreate`/`afterUpdate`, so we must manually attach it to the response object.

#### afterCreate / afterUpdate

Reads meta from response and syncs junction tables:

```typescript
afterCreate: async (response, params) => {
  // Read from response first (set by create method), then fallback to params
  const meta = (response as any).meta || response.data?._meta || params.meta;
  const branchIds = meta?.branch_ids as string[] | undefined;
  const professionIds = meta?.profession_ids as string[] | undefined;
  const candidateId = response.data.id;

  // Delete existing records
  await supabase.from("candidate_branches").delete().eq("candidate_id", candidateId);
  await supabase.from("candidate_professions").delete().eq("candidate_id", candidateId);

  // Insert new records
  if (branchIds?.length > 0) {
    await supabase.from("candidate_branches").insert(
      branchIds.map(branchId => ({ candidate_id: candidateId, branch_id: branchId }))
    );
  }
  
  // Similar for professions...
}
```

---

## Row Level Security (RLS) Policies

### Internal Users

Internal users (admin, internal_recruiter) have full access to manage junction tables:

- **SELECT:** `is_internal_or_call_agent()`
- **INSERT:** `is_internal_user()`
- **UPDATE:** `is_internal_user()`
- **DELETE:** `is_internal_user()`

### Agency Users

Agency users can only view junction records for candidates they have access to:

- **SELECT:** Checks if:
  - `branch_id` is in company's `allowed_branches`, OR
  - Candidate is shared via `candidate_visibility` with `visibility_level = 'shared'`
- **No INSERT/UPDATE/DELETE:** Agencies cannot modify junction tables

### Policy Design Considerations

**Important:** The agency SELECT policies were designed to avoid circular dependencies:

- **Previous issue:** Policies queried `candidates` table, which in turn queried `candidate_branches`, causing infinite recursion during DELETE operations
- **Solution:** Removed queries to `candidates` table from junction table policies
- **Result:** Policies now only check `crm_companies.allowed_branches`/`allowed_professions` and `candidate_visibility`, breaking the recursion loop

---

## Usage Examples

### Creating a Candidate with Branches and Professions

```typescript
// In CandidateCreate component
<SimpleForm>
  <CandidateInputs />
</SimpleForm>

// User selects:
// - Branches: ["IT & Technology", "Finance"]
// - Professions: ["Software Developer"]

// Form submission includes:
{
  first_name: "John",
  last_name: "Doe",
  branch_ids: ["uuid-1", "uuid-2"],  // IT & Technology, Finance
  profession_ids: ["uuid-3"]         // Software Developer
}

// Data provider flow:
// 1. beforeCreate extracts branch_ids/profession_ids to meta
// 2. create preserves meta and attaches to response
// 3. afterCreate reads meta and inserts junction records
```

### Updating Candidate Selections

```typescript
// User changes selections:
// - Removes: "Finance" branch
// - Adds: "Healthcare" branch
// - Adds: "Nurse" profession

// Data provider flow:
// 1. beforeUpdate extracts new branch_ids/profession_ids to meta
// 2. update preserves meta and attaches to response
// 3. afterUpdate:
//    - Deletes ALL existing junction records
//    - Inserts new records based on current selections
```

---

## Common Issues and Solutions

### Issue: Selections Not Saving on Create

**Symptoms:**
- Creating a new candidate with branch/profession selections
- Selections appear in form but don't persist after save

**Root Cause:**
- `afterCreate` was reading from `params.meta`, but React Admin doesn't pass modified `params.meta` to `afterCreate`

**Solution:**
- Updated `create` method to attach `meta` to response object
- Updated `afterCreate` to read from `response.meta` or `response.data._meta` first

### Issue: Infinite Recursion Error on Save

**Symptoms:**
- Console error: `infinite recursion detected in policy for relation "candidate_branches"`
- DELETE operations fail with 500 error

**Root Cause:**
- RLS policies on junction tables queried `candidates` table
- `candidates` table policies queried `candidate_branches` table
- Created circular dependency during policy evaluation

**Solution:**
- Removed `candidates` table queries from junction table SELECT policies
- Policies now only check `crm_companies` and `candidate_visibility` tables
- Separate DELETE policies use simple `is_internal_user()` check

### Issue: Duplicate Key Errors

**Symptoms:**
- Console error: `duplicate key value violates unique constraint "candidate_branches_pkey"`

**Root Cause:**
- DELETE operations failed (due to recursion), so old records weren't removed
- INSERT operations then tried to create duplicate records

**Solution:**
- Fixed RLS policies to allow DELETE operations
- DELETE now succeeds, removing old records before INSERT

---

## Testing

### Manual Testing Checklist

1. **Create Flow:**
   - [ ] Create new candidate
   - [ ] Select multiple branches
   - [ ] Select multiple professions
   - [ ] Save candidate
   - [ ] Verify selections persist after page reload

2. **Update Flow:**
   - [ ] Edit existing candidate
   - [ ] Change branch selections
   - [ ] Change profession selections
   - [ ] Save candidate
   - [ ] Verify new selections persist
   - [ ] Verify old selections are removed

3. **Edge Cases:**
   - [ ] Create candidate with no selections (empty arrays)
   - [ ] Remove all selections from existing candidate
   - [ ] Select profession without selecting its branch (should be filtered out)
   - [ ] Deselect branch with selected professions (professions should auto-remove)

### Console Logging

The implementation includes comprehensive console logging for debugging:

- `beforeCreate/beforeUpdate` - Logs extracted branch_ids and profession_ids
- `create/update method` - Logs meta attachment to response
- `afterCreate/afterUpdate` - Logs meta source and received IDs

Check browser console for these logs when debugging save issues.

---

## Related Documentation

- [Database Schema](./database-schema.md) - Complete table definitions
- [Security Model](./security-model.md) - RLS policies and role capabilities
- [ER Diagram](./er-diagram.md) - Visual relationship diagrams

---

## Future Enhancements

Potential improvements for future phases:

1. **Bulk Operations:** Update branches/professions for multiple candidates
2. **Experience Tracking:** Use `years_experience` field in `candidate_professions` for detailed tracking
3. **Primary Profession:** Use `is_primary` flag to mark candidate's main profession
4. **Branch-Profession Validation:** Enforce that selected professions belong to selected branches
5. **Analytics:** Reporting on branch/profession distribution across candidates
