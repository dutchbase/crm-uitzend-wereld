# Phase 4: Data Migration

**Duration:** 1 week  
**Prerequisites:** Phase 2 & 3 complete (schema and RLS ready)  
**Dependencies:** Existing data source must be accessible

## Objectives

1. Analyze existing candidate/company data structure
2. Map source data to target schema
3. Create data transformation scripts
4. Execute migration to dev environment
5. Validate data integrity and completeness
6. Create rollback procedures
7. Document migration process

## Success Criteria

- [ ] Source data analyzed and documented
- [ ] Data mapping complete (source → target fields)
- [ ] Migration scripts created and tested
- [ ] Test migration successful on dev environment
- [ ] Data integrity validated (no orphaned records)
- [ ] All relationships correctly established
- [ ] Rollback procedure documented and tested
- [ ] Migration report generated
- [ ] Ready for production migration

---

## Overview of Data Migration

**Source Data:** Existing candidate and company records (format to be determined)

**Target Schema:** Custom Atomic CRM schema created in Phase 2

**Migration Approach:**
1. Extract data from source
2. Transform to target schema
3. Load into Supabase (ETL process)
4. Validate and reconcile

---

## Step 4.1: Data Discovery and Analysis

### Identify Data Sources

**Questions to answer:**
1. What format is the existing data? (CSV, Excel, Database, API)
2. How many candidate records exist?
3. How many company records exist?
4. What fields are populated?
5. What is the data quality?

### Request Data Sample

```bash
# Create data analysis directory
mkdir -p migration/source-data
mkdir -p migration/scripts
mkdir -p migration/reports
```

**Deliverable:** Document source data format in `migration/data-source-analysis.md`

Example template:

```markdown
# Source Data Analysis

## Data Source
- Format: [CSV / Excel / PostgreSQL / Other]
- Location: [Path or connection string]
- Last updated: [Date]
- Total records: [Count]

## Candidate Data Structure

| Source Field | Type | Sample Values | Populated % | Notes |
|-------------|------|---------------|-------------|-------|
| Name | Text | "John Doe" | 100% | Single field, needs split |
| Email | Text | "john@example.com" | 85% | Some missing |
| Phone | Text | "+31612345678" | 60% | Various formats |
| ... | ... | ... | ... | ... |

## Company Data Structure

| Source Field | Type | Sample Values | Populated % | Notes |
|-------------|------|---------------|-------------|-------|
| ... | ... | ... | ... | ... |

## Data Quality Issues
- [ ] Duplicate records found
- [ ] Missing required fields
- [ ] Inconsistent formatting
- [ ] Invalid data values
- [ ] Orphaned relationships

## Migration Complexity
- Easy / Medium / Hard
- Estimated transformation effort: [Hours/Days]
```

---

## Step 4.2: Field Mapping

### Create Field Mapping Document

`migration/field-mapping.md`:

```markdown
# Field Mapping: Source → Target

## Candidates

| Source Field | Target Table | Target Field | Transformation | Notes |
|-------------|--------------|--------------|----------------|-------|
| full_name | candidates | first_name | Split on space, first part | May need manual review |
| full_name | candidates | last_name | Split on space, last part | May need manual review |
| email_address | candidates | email | Lowercase, trim | Validate format |
| phone_number | candidates | phone | Normalize format | Remove spaces/dashes |
| country | candidates | location_country | Standardize country codes | Map to ISO codes |
| city | candidates | location_city | As-is | |
| linkedin | candidates | linkedin_url | As-is | Validate URL format |
| hourly_rate | candidates | rate_indication | Parse numeric | Remove currency symbols |
| status | candidate_status_history | status_id | Map to status taxonomy | Create mapping table |
| skills | candidate_professions | profession_id | Parse and map | Many-to-many |
| industry | candidate_branches | branch_id | Map to branch taxonomy | Many-to-many |

## Companies

| Source Field | Target Table | Target Field | Transformation | Notes |
|-------------|--------------|--------------|----------------|-------|
| company_name | crm_companies | name | As-is | |
| type | crm_companies | company_type | Map values | 'agency', 'partner', 'internal' |
| email | crm_companies | contact_email | As-is | |
| ... | ... | ... | ... | ... |

## Default Values

- source: 'data_migration'
- created_at: Migration timestamp
- is_active: true
- deleted_at: NULL

## Unmapped Fields

List fields in source that will NOT be migrated (with reason):
- internal_notes → Migrate separately as activities
- old_id → Store in metadata for reference
```

---

## Step 4.3: Taxonomy Mapping

### Create Branch/Profession Mapping

Before migrating candidates, ensure taxonomy exists.

**Create mapping file:** `migration/taxonomy-mapping.json`

```json
{
  "branches": {
    "IT": "existing-branch-uuid-or-new",
    "Healthcare": "...",
    "Finance": "..."
  },
  "professions": {
    "Software Developer": "profession-uuid",
    "Nurse": "...",
    "...": "..."
  },
  "statuses": {
    "New": "new-lead-status-uuid",
    "Active": "contacted-status-uuid",
    "Placed": "placed-status-uuid",
    "Inactive": "inactive-status-uuid"
  }
}
```

**Script to create missing taxonomy entries:**

`migration/scripts/01-create-taxonomy.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.development' });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role for migration
);

const BRANCHES = ['IT & Technology', 'Healthcare', 'Finance', 'Construction', 'Logistics'];
const PROFESSIONS = ['Software Developer', 'Nurse', 'Accountant', 'Project Manager', 'Truck Driver'];
const STATUSES = [
  { name: 'New Lead', color: '#3B82F6', sort_order: 1 },
  { name: 'Contacted', color: '#10B981', sort_order: 2 },
  { name: 'Qualified', color: '#F59E0B', sort_order: 3 },
  { name: 'Placed', color: '#8B5CF6', sort_order: 4 },
  { name: 'Inactive', color: '#6B7280', sort_order: 5 },
];

async function createTaxonomy() {
  console.log('Creating taxonomy entries...');
  
  // Branches
  const { data: branches, error: branchError } = await supabase
    .from('branches')
    .upsert(BRANCHES.map(name => ({ name })), { onConflict: 'name' })
    .select();
  
  if (branchError) throw branchError;
  console.log(`Created ${branches.length} branches`);
  
  // Professions
  const { data: professions, error: profError } = await supabase
    .from('professions')
    .upsert(PROFESSIONS.map(name => ({ name })), { onConflict: 'name' })
    .select();
  
  if (profError) throw profError;
  console.log(`Created ${professions.length} professions`);
  
  // Statuses
  const { data: statuses, error: statusError } = await supabase
    .from('candidate_statuses')
    .upsert(STATUSES, { onConflict: 'name' })
    .select();
  
  if (statusError) throw statusError;
  console.log(`Created ${statuses.length} statuses`);
  
  // Save mapping to file for reference
  const mapping = {
    branches: Object.fromEntries(branches.map(b => [b.name, b.id])),
    professions: Object.fromEntries(professions.map(p => [p.name, p.id])),
    statuses: Object.fromEntries(statuses.map(s => [s.name, s.id])),
  };
  
  require('fs').writeFileSync(
    'migration/taxonomy-mapping.json',
    JSON.stringify(mapping, null, 2)
  );
  
  console.log('Taxonomy mapping saved to taxonomy-mapping.json');
}

createTaxonomy().catch(console.error);
```

**Run:**
```bash
cd migration
npm install @supabase/supabase-js dotenv
node scripts/01-create-taxonomy.js
```

---

## Step 4.4: Data Extraction

### Extract from Source System

**Example: CSV extraction**

`migration/scripts/02-extract-data.js`:

```javascript
const fs = require('fs');
const csv = require('csv-parser');

async function extractFromCSV(filePath) {
  const records = [];
  
  return new Promise((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => records.push(row))
      .on('end', () => {
        console.log(`Extracted ${records.length} records from ${filePath}`);
        resolve(records);
      })
      .on('error', reject);
  });
}

async function main() {
  const candidates = await extractFromCSV('source-data/candidates.csv');
  const companies = await extractFromCSV('source-data/companies.csv');
  
  // Save as JSON for transformation
  fs.writeFileSync('source-data/candidates.json', JSON.stringify(candidates, null, 2));
  fs.writeFileSync('source-data/companies.json', JSON.stringify(companies, null, 2));
  
  console.log('Extraction complete. Data saved to JSON files.');
}

main().catch(console.error);
```

**Run:**
```bash
npm install csv-parser
node scripts/02-extract-data.js
```

---

## Step 4.5: Data Transformation

### Transform Script

`migration/scripts/03-transform-data.js`:

```javascript
const fs = require('fs');

// Load taxonomy mapping
const taxonomy = JSON.parse(fs.readFileSync('taxonomy-mapping.json', 'utf8'));

function splitName(fullName) {
  const parts = fullName.trim().split(/\s+/);
  return {
    first_name: parts[0] || '',
    last_name: parts.slice(1).join(' ') || parts[0] || 'Unknown'
  };
}

function normalizePhone(phone) {
  if (!phone) return null;
  // Remove all non-numeric except +
  return phone.replace(/[^\d+]/g, '');
}

function parseAvailability(status) {
  const mapping = {
    'Available': 'immediately',
    'Next Month': 'within_1_month',
    'Later': 'within_3_months',
    'Not Available': 'not_available'
  };
  return mapping[status] || 'unknown';
}

function transformCandidate(source) {
  const name = splitName(source.full_name || source.name);
  
  return {
    ...name,
    email: source.email?.toLowerCase().trim() || null,
    phone: normalizePhone(source.phone),
    location_country: source.country || null,
    location_region: source.region || source.state || null,
    location_city: source.city || null,
    linkedin_url: source.linkedin || null,
    availability: parseAvailability(source.status),
    rate_indication: parseFloat(source.hourly_rate) || null,
    source: 'data_migration',
    is_active: true,
    
    // Store original ID for reference
    metadata: {
      original_id: source.id,
      migration_date: new Date().toISOString()
    }
  };
}

function transformCompany(source) {
  const typeMapping = {
    'Agency': 'agency',
    'Partner': 'partner',
    'Internal': 'internal'
  };
  
  return {
    name: source.company_name || source.name,
    company_type: typeMapping[source.type] || 'agency',
    contact_email: source.email?.toLowerCase().trim() || null,
    contact_phone: normalizePhone(source.phone),
    website: source.website || null,
    notes: source.notes || null,
    is_active: source.active !== false,
    
    // Will populate after migration based on preferences
    allowed_branches: [],
    allowed_professions: []
  };
}

async function main() {
  const sourceCandidates = JSON.parse(fs.readFileSync('source-data/candidates.json', 'utf8'));
  const sourceCompanies = JSON.parse(fs.readFileSync('source-data/companies.json', 'utf8'));
  
  const transformedCandidates = sourceCandidates.map(transformCandidate);
  const transformedCompanies = sourceCompanies.map(transformCompany);
  
  // Save transformed data
  fs.writeFileSync('transformed-data/candidates.json', JSON.stringify(transformedCandidates, null, 2));
  fs.writeFileSync('transformed-data/companies.json', JSON.stringify(transformedCompanies, null, 2));
  
  console.log(`Transformed ${transformedCandidates.length} candidates`);
  console.log(`Transformed ${transformedCompanies.length} companies`);
  
  // Generate data quality report
  const missingEmail = transformedCandidates.filter(c => !c.email && !c.phone).length;
  const missingLocation = transformedCandidates.filter(c => !c.location_country).length;
  
  console.log('\nData Quality Report:');
  console.log(`- Records missing both email and phone: ${missingEmail}`);
  console.log(`- Records missing location: ${missingLocation}`);
}

main().catch(console.error);
```

**Run:**
```bash
mkdir transformed-data
node scripts/03-transform-data.js
```

---

## Step 4.6: Data Loading

### Load Script

`migration/scripts/04-load-data.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: '../.env.development' });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const taxonomy = JSON.parse(fs.readFileSync('taxonomy-mapping.json', 'utf8'));

async function loadCompanies() {
  console.log('Loading companies...');
  const companies = JSON.parse(fs.readFileSync('transformed-data/companies.json', 'utf8'));
  
  const { data, error } = await supabase
    .from('crm_companies')
    .insert(companies)
    .select();
  
  if (error) throw error;
  
  console.log(`Loaded ${data.length} companies`);
  
  // Save company ID mapping
  const companyMapping = {};
  companies.forEach((company, index) => {
    if (company.metadata?.original_id) {
      companyMapping[company.metadata.original_id] = data[index].id;
    }
  });
  
  fs.writeFileSync('company-id-mapping.json', JSON.stringify(companyMapping, null, 2));
  
  return data;
}

async function loadCandidates() {
  console.log('Loading candidates...');
  const candidates = JSON.parse(fs.readFileSync('transformed-data/candidates.json', 'utf8'));
  
  // Batch insert (Supabase has 1000 row limit per request)
  const batchSize = 500;
  const allInserted = [];
  
  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    
    const { data, error } = await supabase
      .from('candidates')
      .insert(batch)
      .select();
    
    if (error) {
      console.error(`Error in batch ${i / batchSize + 1}:`, error);
      throw error;
    }
    
    allInserted.push(...data);
    console.log(`Loaded batch ${i / batchSize + 1}: ${data.length} candidates`);
  }
  
  console.log(`Total candidates loaded: ${allInserted.length}`);
  
  // Save candidate ID mapping
  const candidateMapping = {};
  candidates.forEach((candidate, index) => {
    if (candidate.metadata?.original_id) {
      candidateMapping[candidate.metadata.original_id] = allInserted[index].id;
    }
  });
  
  fs.writeFileSync('candidate-id-mapping.json', JSON.stringify(candidateMapping, null, 2));
  
  return allInserted;
}

async function loadRelationships() {
  console.log('Loading candidate relationships...');
  
  // Load original data to get relationships
  const sourceCandidates = JSON.parse(fs.readFileSync('source-data/candidates.json', 'utf8'));
  const candidateMapping = JSON.parse(fs.readFileSync('candidate-id-mapping.json', 'utf8'));
  
  const branchRelations = [];
  const professionRelations = [];
  const statusHistory = [];
  
  sourceCandidates.forEach(source => {
    const newId = candidateMapping[source.id];
    if (!newId) return;
    
    // Map branches
    if (source.industry) {
      const branchId = taxonomy.branches[source.industry];
      if (branchId) {
        branchRelations.push({ candidate_id: newId, branch_id: branchId });
      }
    }
    
    // Map professions
    if (source.skills) {
      const skills = Array.isArray(source.skills) ? source.skills : source.skills.split(',');
      skills.forEach(skill => {
        const professionId = taxonomy.professions[skill.trim()];
        if (professionId) {
          professionRelations.push({ 
            candidate_id: newId, 
            profession_id: professionId,
            years_experience: source.years_experience || null
          });
        }
      });
    }
    
    // Map status
    if (source.status) {
      const statusId = taxonomy.statuses[source.status];
      if (statusId) {
        statusHistory.push({
          candidate_id: newId,
          status_id: statusId,
          notes: 'Migrated from old system'
        });
      }
    }
  });
  
  // Insert relationships
  if (branchRelations.length > 0) {
    const { error } = await supabase.from('candidate_branches').insert(branchRelations);
    if (error) throw error;
    console.log(`Loaded ${branchRelations.length} branch relationships`);
  }
  
  if (professionRelations.length > 0) {
    const { error } = await supabase.from('candidate_professions').insert(professionRelations);
    if (error) throw error;
    console.log(`Loaded ${professionRelations.length} profession relationships`);
  }
  
  if (statusHistory.length > 0) {
    const { error } = await supabase.from('candidate_status_history').insert(statusHistory);
    if (error) throw error;
    console.log(`Loaded ${statusHistory.length} status records`);
  }
}

async function main() {
  try {
    await loadCompanies();
    await loadCandidates();
    await loadRelationships();
    
    console.log('\nMigration complete!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

main();
```

**Run:**
```bash
node scripts/04-load-data.js
```

---

## Step 4.7: Data Validation

### Validation Script

`migration/scripts/05-validate-data.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
require('dotenv').config({ path: '../.env.development' });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function validateMigration() {
  const report = {
    timestamp: new Date().toISOString(),
    checks: []
  };
  
  // Check 1: Record counts
  const { count: candidateCount } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: true });
  
  const { count: companyCount } = await supabase
    .from('crm_companies')
    .select('*', { count: 'exact', head: true });
  
  report.checks.push({
    name: 'Record Counts',
    candidates: candidateCount,
    companies: companyCount
  });
  
  // Check 2: Data integrity
  const { data: orphanedBranches } = await supabase.rpc('check_orphaned_relationships');
  
  report.checks.push({
    name: 'Data Integrity',
    orphaned_branches: orphanedBranches?.length || 0
  });
  
  // Check 3: Required fields
  const { count: missingEmailPhone } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: true })
    .is('email', null)
    .is('phone', null);
  
  report.checks.push({
    name: 'Required Fields',
    missing_email_and_phone: missingEmailPhone
  });
  
  // Check 4: Sample data
  const { data: sampleCandidates } = await supabase
    .from('candidates_full')
    .select('*')
    .limit(5);
  
  report.sample_candidates = sampleCandidates;
  
  // Save report
  fs.writeFileSync('reports/migration-validation.json', JSON.stringify(report, null, 2));
  
  console.log('Validation Report:');
  console.log(JSON.stringify(report, null, 2));
  
  return report;
}

validateMigration().catch(console.error);
```

---

## Step 4.8: Create Rollback Script

### Rollback Script

`migration/scripts/06-rollback.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '../.env.development' });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function rollback() {
  console.warn('⚠️  WARNING: This will delete all migrated data!');
  console.log('Rolling back migration...');
  
  // Delete in reverse order of creation (respecting foreign keys)
  
  // 1. Delete relationships
  await supabase.from('candidate_branches').delete().eq('source', 'data_migration');
  await supabase.from('candidate_professions').delete().eq('source', 'data_migration');
  await supabase.from('candidate_status_history').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  
  // 2. Delete candidates
  const { error: candidateError } = await supabase
    .from('candidates')
    .delete()
    .eq('source', 'data_migration');
  
  if (candidateError) throw candidateError;
  console.log('Deleted migrated candidates');
  
  // 3. Delete companies (except Internet Nederland)
  const { error: companyError } = await supabase
    .from('crm_companies')
    .delete()
    .neq('name', 'Internet Nederland');
  
  if (companyError) throw companyError;
  console.log('Deleted migrated companies');
  
  console.log('Rollback complete.');
}

rollback().catch(console.error);
```

---

## Step 4.9: Migration Report

### Generate Report

`migration/scripts/07-generate-report.js`:

```javascript
const fs = require('fs');

function generateReport() {
  const validation = JSON.parse(fs.readFileSync('reports/migration-validation.json', 'utf8'));
  
  const report = `# Migration Report

## Summary
- **Date**: ${validation.timestamp}
- **Candidates Migrated**: ${validation.checks[0].candidates}
- **Companies Migrated**: ${validation.checks[0].companies}

## Data Quality
- **Missing Contact Info**: ${validation.checks[2].missing_email_and_phone} candidates
- **Orphaned Relationships**: ${validation.checks[1].orphaned_branches}

## Issues Found
${validation.checks[2].missing_email_and_phone > 0 ? 
  '- ⚠️ Some candidates missing both email and phone' : 
  '- ✅ All candidates have contact information'}

## Sample Candidates
${validation.sample_candidates.map(c => 
  `- ${c.first_name} ${c.last_name} (${c.email || 'no email'})`
).join('\n')}

## Next Steps
- [ ] Review data quality issues
- [ ] Manually fix records missing contact info
- [ ] Verify branch/profession mappings
- [ ] Test with RLS policies
- [ ] Prepare for staging migration
`;

  fs.writeFileSync('reports/migration-report.md', report);
  console.log('Report generated: reports/migration-report.md');
}

generateReport();
```

---

## Deliverables Checklist

- [ ] Source data analyzed and documented
- [ ] Field mapping complete
- [ ] Taxonomy mapping created
- [ ] Data extraction script working
- [ ] Data transformation script working
- [ ] Data loading script working
- [ ] Relationships migrated correctly
- [ ] Data validation passed
- [ ] Rollback script tested
- [ ] Migration report generated
- [ ] Migration documentation complete

---

## Troubleshooting

### Issue: Batch insert fails

**Solution:**
- Reduce batch size
- Check for data type mismatches
- Validate required fields

### Issue: Foreign key violations

**Solution:**
- Ensure parent records created first
- Verify ID mappings are correct
- Check for NULL values in required FKs

### Issue: Duplicate key violations

**Solution:**
- Check for duplicate emails
- Use `on_conflict` in upsert
- Deduplicate source data

---

## Next Phase

Once Phase 4 is complete, proceed to **Phase 5: Frontend Customization**.

**Handoff Requirements:**
- All data migrated successfully
- Validation report shows acceptable quality
- Rollback procedure documented
- Ready to build UI on migrated data
