# Phase 8: AVG/GDPR Compliance

**Duration:** 1 week  
**Prerequisites:** Phase 2 complete (schema in place)  
**Dependencies:** None (can run in parallel with Phase 5-7)

## Objectives

1. Implement soft delete functionality
2. Create GDPR data export feature
3. Implement right to be forgotten (hard delete)
4. Build audit trail for data access and modifications
5. Create data retention policies
6. Document compliance procedures

## Success Criteria

- [ ] Soft delete working (candidates marked deleted_at, not shown in queries)
- [ ] GDPR data export generates complete JSON/CSV
- [ ] Hard delete removes all candidate data and relationships
- [ ] Audit trail logs all data access and modifications
- [ ] Data retention policies documented
- [ ] Compliance documentation complete
- [ ] Privacy policy updated

---

## Overview of GDPR Requirements

**Key Rights:**
1. **Right to Access:** Users can request their data
2. **Right to Portability:** Data export in machine-readable format
3. **Right to Erasure:** Delete personal data
4. **Right to Rectification:** Update incorrect data
5. **Right to Restriction:** Limit data processing

**Implementation:**
- Soft delete for operational needs (can restore)
- Hard delete for GDPR erasure requests (permanent)
- Audit trail for accountability
- Data export in JSON + CSV format

---

## Step 8.1: Soft Delete Implementation

### Verify Soft Delete in Schema

Soft delete already implemented in Phase 2:

```sql
-- Candidates table has deleted_at field
ALTER TABLE candidates ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_candidates_deleted 
ON candidates(deleted_at) WHERE deleted_at IS NULL;
```

### Create Soft Delete Function

`supabase/migrations/XXXX_soft_delete_functions.sql`:

```sql
-- =============================================
-- SOFT DELETE FUNCTIONS
-- =============================================

-- Function: Soft delete candidate
CREATE OR REPLACE FUNCTION soft_delete_candidate(candidate_uuid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only admins and internal recruiters can soft delete
  IF NOT is_internal_user() THEN
    RAISE EXCEPTION 'Unauthorized: Only internal users can delete candidates';
  END IF;
  
  UPDATE candidates
  SET 
    deleted_at = now(),
    updated_at = now()
  WHERE id = candidate_uuid
  AND deleted_at IS NULL;
  
  -- Log activity
  INSERT INTO crm_activities (
    entity_type,
    entity_id,
    activity_type,
    summary,
    created_by
  ) VALUES (
    'candidate',
    candidate_uuid,
    'status_change',
    'Candidate soft deleted',
    auth.uid()
  );
END;
$$;

-- Function: Restore soft deleted candidate
CREATE OR REPLACE FUNCTION restore_candidate(candidate_uuid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can restore candidates';
  END IF;
  
  UPDATE candidates
  SET 
    deleted_at = NULL,
    updated_at = now()
  WHERE id = candidate_uuid;
  
  INSERT INTO crm_activities (
    entity_type,
    entity_id,
    activity_type,
    summary,
    created_by
  ) VALUES (
    'candidate',
    candidate_uuid,
    'status_change',
    'Candidate restored',
    auth.uid()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION soft_delete_candidate(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION restore_candidate(UUID) TO authenticated;
```

---

## Step 8.2: GDPR Data Export

### Create Data Export Function

```sql
-- =============================================
-- GDPR DATA EXPORT
-- =============================================

-- Function: Export all candidate data (GDPR Article 15 + 20)
CREATE OR REPLACE FUNCTION export_candidate_data(candidate_uuid UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSONB;
  candidate_data JSONB;
  activities_data JSONB;
  visibility_data JSONB;
  branches_data JSONB;
  professions_data JSONB;
  tags_data JSONB;
  status_history_data JSONB;
BEGIN
  -- Verify access (admins, internal recruiters, or the candidate themselves if user)
  IF NOT (is_internal_user() OR auth.uid()::text = candidate_uuid::text) THEN
    RAISE EXCEPTION 'Unauthorized: Cannot export this candidate data';
  END IF;
  
  -- Get candidate core data
  SELECT to_jsonb(c.*) INTO candidate_data
  FROM candidates c
  WHERE c.id = candidate_uuid;
  
  IF candidate_data IS NULL THEN
    RAISE EXCEPTION 'Candidate not found';
  END IF;
  
  -- Get activities
  SELECT jsonb_agg(to_jsonb(a.*)) INTO activities_data
  FROM crm_activities a
  WHERE a.entity_type = 'candidate' AND a.entity_id = candidate_uuid;
  
  -- Get visibility records
  SELECT jsonb_agg(to_jsonb(cv.*)) INTO visibility_data
  FROM candidate_visibility cv
  WHERE cv.candidate_id = candidate_uuid;
  
  -- Get branches
  SELECT jsonb_agg(to_jsonb(b.*)) INTO branches_data
  FROM candidate_branches cb
  JOIN branches b ON b.id = cb.branch_id
  WHERE cb.candidate_id = candidate_uuid;
  
  -- Get professions
  SELECT jsonb_agg(to_jsonb(p.*)) INTO professions_data
  FROM candidate_professions cp
  JOIN professions p ON p.id = cp.profession_id
  WHERE cp.candidate_id = candidate_uuid;
  
  -- Get tags
  SELECT jsonb_agg(to_jsonb(t.*)) INTO tags_data
  FROM candidate_tags ct
  JOIN tags t ON t.id = ct.tag_id
  WHERE ct.candidate_id = candidate_uuid;
  
  -- Get status history
  SELECT jsonb_agg(to_jsonb(csh.*)) INTO status_history_data
  FROM candidate_status_history csh
  WHERE csh.candidate_id = candidate_uuid;
  
  -- Compile complete export
  result := jsonb_build_object(
    'export_date', now(),
    'export_type', 'GDPR Data Subject Request',
    'candidate', candidate_data,
    'activities', COALESCE(activities_data, '[]'::jsonb),
    'visibility_records', COALESCE(visibility_data, '[]'::jsonb),
    'branches', COALESCE(branches_data, '[]'::jsonb),
    'professions', COALESCE(professions_data, '[]'::jsonb),
    'tags', COALESCE(tags_data, '[]'::jsonb),
    'status_history', COALESCE(status_history_data, '[]'::jsonb)
  );
  
  -- Log export request
  INSERT INTO crm_activities (
    entity_type,
    entity_id,
    activity_type,
    summary,
    created_by
  ) VALUES (
    'candidate',
    candidate_uuid,
    'note',
    'GDPR data export requested',
    auth.uid()
  );
  
  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION export_candidate_data(UUID) TO authenticated;
```

---

## Step 8.3: Right to be Forgotten (Hard Delete)

### Create Hard Delete Function

```sql
-- =============================================
-- GDPR RIGHT TO ERASURE (Hard Delete)
-- =============================================

-- Function: Permanently delete candidate and all related data
CREATE OR REPLACE FUNCTION hard_delete_candidate(
  candidate_uuid UUID,
  deletion_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  candidate_name TEXT;
BEGIN
  -- Only admins can hard delete
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can permanently delete candidates';
  END IF;
  
  -- Get candidate name for log
  SELECT first_name || ' ' || last_name INTO candidate_name
  FROM candidates
  WHERE id = candidate_uuid;
  
  IF candidate_name IS NULL THEN
    RAISE EXCEPTION 'Candidate not found';
  END IF;
  
  -- Log deletion request BEFORE deleting (for audit)
  INSERT INTO deletion_audit_log (
    entity_type,
    entity_id,
    entity_name,
    deleted_by,
    deletion_reason,
    deleted_at
  ) VALUES (
    'candidate',
    candidate_uuid,
    candidate_name,
    auth.uid(),
    deletion_reason,
    now()
  );
  
  -- Delete all related records (CASCADE will handle some, manual for others)
  
  -- Delete activities
  DELETE FROM crm_activities 
  WHERE entity_type = 'candidate' AND entity_id = candidate_uuid;
  
  -- Delete visibility records
  DELETE FROM candidate_visibility WHERE candidate_id = candidate_uuid;
  
  -- Delete status history
  DELETE FROM candidate_status_history WHERE candidate_id = candidate_uuid;
  
  -- Delete junction table records
  DELETE FROM candidate_branches WHERE candidate_id = candidate_uuid;
  DELETE FROM candidate_professions WHERE candidate_id = candidate_uuid;
  DELETE FROM candidate_tags WHERE candidate_id = candidate_uuid;
  
  -- Finally, delete candidate
  DELETE FROM candidates WHERE id = candidate_uuid;
  
  RAISE NOTICE 'Candidate % permanently deleted', candidate_name;
END;
$$;

-- Create deletion audit log table
CREATE TABLE IF NOT EXISTS deletion_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  entity_name TEXT,
  deleted_by UUID REFERENCES auth.users(id),
  deletion_reason TEXT NOT NULL,
  deleted_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_deletion_audit_entity ON deletion_audit_log(entity_type, entity_id);
CREATE INDEX idx_deletion_audit_deleted_at ON deletion_audit_log(deleted_at);

GRANT EXECUTE ON FUNCTION hard_delete_candidate(UUID, TEXT) TO authenticated;
```

---

## Step 8.4: Audit Trail Implementation

### Create Audit Log Trigger

```sql
-- =============================================
-- AUDIT TRAIL
-- =============================================

-- Create audit log table
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name TEXT NOT NULL,
  record_id UUID NOT NULL,
  action TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
  old_data JSONB,
  new_data JSONB,
  changed_fields TEXT[],
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT now(),
  ip_address INET
);

CREATE INDEX idx_audit_log_table ON audit_log(table_name, record_id);
CREATE INDEX idx_audit_log_user ON audit_log(changed_by);
CREATE INDEX idx_audit_log_timestamp ON audit_log(changed_at DESC);

-- Audit trigger function
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  changed_fields TEXT[];
  old_jsonb JSONB;
  new_jsonb JSONB;
BEGIN
  -- Convert records to JSONB
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    old_jsonb := to_jsonb(OLD);
  END IF;
  
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    new_jsonb := to_jsonb(NEW);
  END IF;
  
  -- For UPDATE, detect changed fields
  IF TG_OP = 'UPDATE' THEN
    SELECT array_agg(key) INTO changed_fields
    FROM jsonb_each(old_jsonb)
    WHERE value IS DISTINCT FROM new_jsonb->key;
  END IF;
  
  -- Insert audit record
  INSERT INTO audit_log (
    table_name,
    record_id,
    action,
    old_data,
    new_data,
    changed_fields,
    changed_by,
    ip_address
  ) VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP,
    old_jsonb,
    new_jsonb,
    changed_fields,
    auth.uid(),
    inet_client_addr()
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Apply audit trigger to candidates table
CREATE TRIGGER candidates_audit_trigger
AFTER INSERT OR UPDATE OR DELETE ON candidates
FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- Apply to other sensitive tables
CREATE TRIGGER candidate_visibility_audit_trigger
AFTER INSERT OR UPDATE OR DELETE ON candidate_visibility
FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER vacancies_audit_trigger
AFTER INSERT OR UPDATE OR DELETE ON vacancies
FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
```

---

## Step 8.5: Data Retention Policies

### Create Retention Policy Function

```sql
-- =============================================
-- DATA RETENTION POLICIES
-- =============================================

-- Function: Archive old soft-deleted candidates
CREATE OR REPLACE FUNCTION archive_old_deletions(retention_days INTEGER DEFAULT 90)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  archived_count INTEGER;
BEGIN
  -- Only admins can run archival
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only admins can archive data';
  END IF;
  
  -- Move to archive table (optional)
  -- Or permanently delete candidates deleted > retention_days ago
  
  WITH deleted_candidates AS (
    DELETE FROM candidates
    WHERE 
      deleted_at IS NOT NULL
      AND deleted_at < (now() - (retention_days || ' days')::INTERVAL)
    RETURNING *
  )
  SELECT COUNT(*) INTO archived_count FROM deleted_candidates;
  
  -- Log archival
  INSERT INTO crm_activities (
    entity_type,
    entity_id,
    activity_type,
    summary,
    metadata,
    created_by
  ) VALUES (
    'company',
    (SELECT id FROM crm_companies WHERE company_type = 'internal' LIMIT 1),
    'note',
    'Data retention: Archived old deletions',
    jsonb_build_object('count', archived_count, 'retention_days', retention_days),
    auth.uid()
  );
  
  RETURN archived_count;
END;
$$;

GRANT EXECUTE ON FUNCTION archive_old_deletions(INTEGER) TO authenticated;
```

### Schedule Retention Policy (via n8n or Supabase cron)

**n8n Workflow:**
- Trigger: Cron (monthly)
- Action: Call `archive_old_deletions(90)`

---

## Step 8.6: Frontend Integration

### GDPR Export UI Component

`src/components/gdpr/DataExportDialog.tsx`:

```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface DataExportDialogProps {
  candidateId: string;
  onClose: () => void;
}

export function DataExportDialog({ candidateId, onClose }: DataExportDialogProps) {
  const [loading, setLoading] = useState(false);
  
  const handleExport = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('export_candidate_data', {
        candidate_uuid: candidateId,
      });
      
      if (error) throw error;
      
      // Download as JSON
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `candidate-data-${candidateId}.json`;
      link.click();
      URL.revokeObjectURL(url);
      
      onClose();
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export Candidate Data</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-gray-600">
          This will export all data associated with this candidate in JSON format, 
          in compliance with GDPR data portability requirements.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={loading}>
            <Download className="mr-2 h-4 w-4" />
            {loading ? 'Exporting...' : 'Export Data'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

### Hard Delete Confirmation Dialog

`src/components/gdpr/DeleteConfirmationDialog.tsx`:

```typescript
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AlertTriangle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface DeleteConfirmationDialogProps {
  candidateId: string;
  candidateName: string;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteConfirmationDialog({
  candidateId,
  candidateName,
  onClose,
  onDeleted,
}: DeleteConfirmationDialogProps) {
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmation, setConfirmation] = useState('');
  
  const handleDelete = async () => {
    if (confirmation !== 'DELETE') {
      alert('Please type DELETE to confirm');
      return;
    }
    
    if (!reason.trim()) {
      alert('Please provide a deletion reason');
      return;
    }
    
    setLoading(true);
    try {
      const { error } = await supabase.rpc('hard_delete_candidate', {
        candidate_uuid: candidateId,
        deletion_reason: reason,
      });
      
      if (error) throw error;
      
      alert('Candidate permanently deleted');
      onDeleted();
      onClose();
    } catch (error) {
      console.error('Delete failed:', error);
      alert('Delete failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle />
            Permanently Delete Candidate
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            This action <strong>cannot be undone</strong>. This will permanently delete:
          </p>
          <ul className="text-sm list-disc list-inside text-gray-600">
            <li>Candidate: {candidateName}</li>
            <li>All activities and notes</li>
            <li>All visibility records</li>
            <li>All relationships (branches, professions, tags)</li>
          </ul>
          
          <div>
            <label className="block text-sm font-medium mb-1">
              Deletion Reason (required)
            </label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., GDPR erasure request from data subject"
              rows={3}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">
              Type <code>DELETE</code> to confirm
            </label>
            <Input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="DELETE"
            />
          </div>
        </div>
        
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleDelete} 
            disabled={loading || confirmation !== 'DELETE'}
          >
            {loading ? 'Deleting...' : 'Permanently Delete'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

---

## Step 8.7: Compliance Documentation

### Create GDPR Compliance Document

`docs/gdpr-compliance.md`:

```markdown
# GDPR Compliance Documentation

## Overview
This document outlines how the Atomic CRM platform complies with GDPR/AVG requirements.

## Data Controller
**Internet Nederland**
- Responsible for determining purposes and means of data processing
- Contact: privacy@internetnederland.nl

## Data Processed
**Candidate Data:**
- Name, email, phone number
- Location information
- Professional information (branches, professions)
- Communication history (calls, emails, notes)

**Legal Basis:** Legitimate interest (recruitment services)

## Data Subject Rights

### 1. Right to Access (Article 15)
**Implementation:** `export_candidate_data()` function
**Process:**
1. Candidate requests data via email to privacy@internetnederland.nl
2. Admin verifies identity
3. Admin uses GDPR export feature in CRM
4. Data sent to candidate within 30 days

### 2. Right to Portability (Article 20)
**Implementation:** Same as Right to Access
**Format:** JSON (machine-readable)

### 3. Right to Erasure (Article 17)
**Implementation:** `hard_delete_candidate()` function
**Process:**
1. Candidate requests deletion
2. Admin verifies request is valid
3. Admin uses hard delete feature
4. Deletion logged in audit trail
5. Confirmation sent to candidate

### 4. Right to Rectification (Article 16)
**Implementation:** Standard update functionality
**Process:**
1. Candidate requests correction
2. Admin or recruiter updates record
3. Change logged in audit trail

### 5. Right to Restriction (Article 18)
**Implementation:** Soft delete + status flag
**Process:**
1. Candidate requests restriction
2. Candidate record soft deleted
3. No further processing until restriction lifted

## Data Retention

**Active Candidates:** Retained indefinitely while active
**Soft Deleted:** Retained for 90 days, then permanently deleted
**Audit Logs:** Retained for 7 years (legal requirement)
**Deletion Logs:** Retained permanently (accountability)

## Security Measures

1. **Access Control:** Row Level Security (RLS)
2. **Encryption:** TLS in transit, AES-256 at rest
3. **Authentication:** Supabase Auth with MFA support
4. **Audit Trail:** All data access and modifications logged
5. **Backups:** Daily backups with point-in-time recovery

## Data Sharing

**Internal:** Only authorized staff (recruiters, admins)
**External:** Only with candidate consent (visibility unlock)
**Cross-Border:** No transfers outside EU (Supabase EU region)

## Incident Response

**Data Breach Procedure:**
1. Detect and contain breach
2. Assess impact
3. Notify authorities within 72 hours (if required)
4. Notify affected individuals
5. Document incident

## Compliance Checklist

- [x] Data protection by design
- [x] Data minimization
- [x] Purpose limitation
- [x] Storage limitation (retention policies)
- [x] Data subject rights implementation
- [x] Audit trail
- [x] Security measures
- [x] Privacy policy
- [x] Data processing agreement (with Supabase)

## Regular Reviews

- **Quarterly:** Review audit logs
- **Annually:** Privacy impact assessment
- **As needed:** Update after significant changes
```

---

## Deliverables Checklist

**Functions:**
- [ ] Soft delete function implemented
- [ ] Restore function implemented
- [ ] GDPR data export function working
- [ ] Hard delete function working
- [ ] Audit trail triggers created
- [ ] Data retention policy function created

**UI Components:**
- [ ] Data export dialog
- [ ] Hard delete confirmation dialog
- [ ] Audit log viewer (admin)

**Documentation:**
- [ ] GDPR compliance documentation
- [ ] Privacy policy
- [ ] Data retention policy
- [ ] Incident response procedure

**Testing:**
- [ ] Test soft delete and restore
- [ ] Test GDPR export (verify completeness)
- [ ] Test hard delete (verify all data removed)
- [ ] Verify audit trail logging
- [ ] Test retention policy

---

## Next Phase

Once Phase 8 is complete, proceed to **Phase 9: Testing & QA**.

**Handoff Requirements:**
- All GDPR functions working and tested
- Compliance documentation complete
- Ready for comprehensive testing
