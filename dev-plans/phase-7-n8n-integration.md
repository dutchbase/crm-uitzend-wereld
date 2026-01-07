# Phase 7: n8n Integration

**Duration:** 1 week  
**Prerequisites:** Phase 2 complete (schema with webhooks), n8n instance accessible  
**Dependencies:** Existing n8n instance

## Objectives

1. Configure Supabase webhooks for key events
2. Create n8n workflows for automation
3. Set up email sending via direct SMTP (Brevo fallback)
4. Test webhook delivery and workflow execution
5. Create error handling and monitoring

## Success Criteria

- [ ] Supabase webhooks configured and firing
- [ ] n8n workflows receiving webhook events
- [ ] Email sending working (SMTP or Brevo)
- [ ] Candidate segmentation workflow functional
- [ ] Matching notification workflow functional
- [ ] Error handling in place
- [ ] Workflow documentation complete

---

## Overview of n8n Integration

**Integration Points:**
1. **Webhooks:** Supabase → n8n (event-driven triggers)
2. **API Calls:** n8n → Supabase (data queries/updates)
3. **Email:** n8n → SMTP/Brevo (communications)
4. **Scheduled Jobs:** n8n cron triggers (periodic tasks)

**Key Workflows:**
1. Candidate created → Send welcome email
2. Vacancy created → Run matching and notify
3. Unlock requested → Notify admin for approval
4. Segmentation export → Send to agency via email

---

## Step 7.1: Access and Configure n8n

### Access Existing n8n Instance

**Provided:** You have an existing n8n instance (cloud or self-hosted).

**Verify access:**
1. Log in to n8n instance
2. Verify you have editor permissions
3. Note the webhook URL base (e.g., `https://n8n.yourdomain.com/webhook/`)

### Create n8n Credentials

**Supabase Credentials:**
1. In n8n: Credentials → Add Credential
2. Type: `Supabase API`
3. Configure:
   - **Host:** Your Supabase project URL
   - **Service Role Key:** From Supabase dashboard (Settings → API)

**SMTP Credentials (Direct Email):**
1. Type: `SMTP`
2. Configure:
   - **Host:** Your SMTP server (e.g., `smtp.gmail.com`, `smtp.office365.com`)
   - **Port:** 587 (TLS) or 465 (SSL)
   - **User:** Your email address
   - **Password:** App password or SMTP password

**Brevo Credentials (Fallback):**
1. Type: `Sendinblue API` (Brevo's old name)
2. Configure:
   - **API Key:** From Brevo dashboard

---

## Step 7.2: Configure Supabase Webhooks

### Enable Database Webhooks

In Supabase Dashboard → Database → Webhooks:

#### Webhook 1: Candidate Created

**Configuration:**
- **Name:** `candidate-created`
- **Table:** `candidates`
- **Events:** `INSERT`
- **HTTP Request:**
  - **Method:** POST
  - **URL:** `https://n8n.yourdomain.com/webhook/candidate-created`
  - **Headers:**
    - `Content-Type`: `application/json`
    - `X-Webhook-Secret`: `[secret-token]` (generate random token)

#### Webhook 2: Vacancy Created

**Configuration:**
- **Name:** `vacancy-created`
- **Table:** `vacancies`
- **Events:** `INSERT`
- **HTTP Request:**
  - **Method:** POST
  - **URL:** `https://n8n.yourdomain.com/webhook/vacancy-created`
  - **Headers:**
    - `Content-Type`: `application/json`
    - `X-Webhook-Secret`: `[secret-token]`

#### Webhook 3: Unlock Requested

**Configuration:**
- **Name:** `unlock-requested`
- **Table:** `candidate_visibility`
- **Events:** `INSERT`
- **HTTP Request:**
  - **Method:** POST
  - **URL:** `https://n8n.yourdomain.com/webhook/unlock-requested`
  - **Headers:**
    - `Content-Type`: `application/json`
    - `X-Webhook-Secret`: `[secret-token]`

#### Webhook 4: Activity Logged

**Configuration:**
- **Name:** `activity-logged`
- **Table:** `crm_activities`
- **Events:** `INSERT`
- **HTTP Request:**
  - **Method:** POST
  - **URL:** `https://n8n.yourdomain.com/webhook/activity-logged`
  - **Headers:**
    - `Content-Type`: `application/json`
    - `X-Webhook-Secret:** `[secret-token]`

**Security Note:** Store webhook secrets securely. Validate them in n8n workflows.

---

## Step 7.3: Create n8n Workflow 1 - Candidate Created

### Workflow: Send Welcome Email

**Trigger:** Webhook `candidate-created`

**Steps:**
1. **Webhook Trigger** (receives Supabase event)
2. **Verify Secret** (security check)
3. **Get Candidate Details** (Supabase API call)
4. **Send Email** (SMTP or Brevo)

**n8n Workflow JSON:**

```json
{
  "name": "Candidate Created - Welcome Email",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "candidate-created",
        "options": {}
      },
      "name": "Webhook",
      "type": "n8n-nodes-base.webhook",
      "position": [250, 300]
    },
    {
      "parameters": {
        "conditions": {
          "string": [
            {
              "value1": "={{$node[\"Webhook\"].json[\"headers\"][\"x-webhook-secret\"]}}",
              "value2": "YOUR_SECRET_TOKEN"
            }
          ]
        }
      },
      "name": "Verify Secret",
      "type": "n8n-nodes-base.if",
      "position": [450, 300]
    },
    {
      "parameters": {
        "operation": "select",
        "table": "candidates",
        "filters": {
          "conditions": [
            {
              "keyName": "id",
              "operator": "eq",
              "value": "={{$node[\"Webhook\"].json[\"record\"][\"id\"]}}"
            }
          ]
        }
      },
      "name": "Get Candidate",
      "type": "n8n-nodes-base.supabase",
      "credentials": {
        "supabaseApi": {
          "id": "1",
          "name": "Supabase API account"
        }
      },
      "position": [650, 300]
    },
    {
      "parameters": {
        "fromEmail": "no-reply@internetnederland.nl",
        "toEmail": "={{$node[\"Get Candidate\"].json[\"email\"]}}",
        "subject": "Welcome to Our Candidate Database",
        "text": "Hello {{$node[\"Get Candidate\"].json[\"first_name\"]}},\n\nThank you for registering!\n\nBest regards,\nInternet Nederland"
      },
      "name": "Send Email",
      "type": "n8n-nodes-base.emailSend",
      "credentials": {
        "smtp": {
          "id": "2",
          "name": "SMTP account"
        }
      },
      "position": [850, 300]
    }
  ],
  "connections": {
    "Webhook": {
      "main": [[{"node": "Verify Secret", "type": "main", "index": 0}]]
    },
    "Verify Secret": {
      "main": [[{"node": "Get Candidate", "type": "main", "index": 0}]]
    },
    "Get Candidate": {
      "main": [[{"node": "Send Email", "type": "main", "index": 0}]]
    }
  }
}
```

**Import to n8n:**
1. Copy JSON above
2. In n8n: Workflows → Import from JSON
3. Paste JSON
4. Update credentials IDs
5. Update webhook secret
6. Activate workflow

**Test:**
```sql
-- In Supabase SQL Editor, create test candidate
INSERT INTO candidates (first_name, last_name, email)
VALUES ('Test', 'User', 'test@example.com');

-- Check n8n execution history for webhook delivery
```

---

## Step 7.4: Create n8n Workflow 2 - Vacancy Matching Notification

### Workflow: Run Matching and Notify Agency

**Trigger:** Webhook `vacancy-created`

**Steps:**
1. Webhook Trigger
2. Verify Secret
3. Run Matching (Supabase RPC call)
4. Format Results
5. Send Email to Agency

**n8n Workflow Pseudocode:**

```
1. Receive vacancy-created webhook
2. Verify secret
3. Call Supabase RPC: match_candidates_to_vacancy(vacancy_id)
4. Get top 5 matches
5. Format email with candidate list
6. Send email to agency contact
```

**Implementation:**

Create workflow similar to Workflow 1, but:
- In "Run Matching" node, use Supabase HTTP Request:
  - Method: POST
  - URL: `https://[project].supabase.co/rest/v1/rpc/match_candidates_to_vacancy`
  - Headers: `Authorization: Bearer [service-role-key]`, `apikey: [service-role-key]`
  - Body: `{ "vacancy_uuid": "{{$node['Webhook'].json['record']['id']}}", "limit_results": 5 }`

- In "Send Email" node:
  - To: Agency contact email (lookup from `crm_companies` table)
  - Subject: `New Matching Results for {{vacancy_title}}`
  - Body: HTML template with top matches

---

## Step 7.5: Create n8n Workflow 3 - Unlock Request Notification

### Workflow: Notify Admin of Unlock Request

**Trigger:** Webhook `unlock-requested`

**Steps:**
1. Receive unlock request webhook
2. Get candidate details
3. Get agency details
4. Send email to admin/internal recruiter

**Email Template:**

```
Subject: Unlock Request for Candidate

An agency has requested access to a candidate:

Agency: [Agency Name]
Candidate: [Redacted Name]
Requested by: [User Email]
Reason: [Unlock Reason]

Approve unlock:
[Link to admin panel]
```

---

## Step 7.6: Create n8n Workflow 4 - Candidate Segmentation Export

### Workflow: Export Segment and Send to Agency

**Trigger:** Manual webhook or scheduled

**Steps:**
1. Receive segmentation criteria (branch, profession, status)
2. Query Supabase for matching candidates (respecting RLS)
3. Export to CSV
4. Send CSV via email

**Implementation:**

```
1. Webhook trigger with parameters:
   - branch_id
   - profession_id
   - company_id (for RLS context)

2. Set Supabase auth context (use service role, but simulate user role)

3. Query candidates:
   SELECT * FROM candidates_full
   WHERE 
     branches @> ARRAY['{{branch}}']
     AND professions @> ARRAY['{{profession}}']
   LIMIT 100

4. Convert to CSV (use n8n Spreadsheet File node)

5. Send email with CSV attachment
```

---

## Step 7.7: Error Handling and Monitoring

### Add Error Handling to All Workflows

**In each workflow, add:**

1. **Error Trigger Node:**
   - Catches workflow errors
   - Logs to Supabase `error_logs` table
   - Sends notification to admin

2. **Retry Logic:**
   - Configure node settings: Retry on Fail (3 times)
   - Exponential backoff

3. **Logging:**
   - Log all webhook deliveries to Supabase
   - Create `webhook_logs` table for audit trail

### Create Error Logs Table

```sql
CREATE TABLE IF NOT EXISTS webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_name TEXT NOT NULL,
  payload JSONB,
  status TEXT, -- 'success', 'error'
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Log Webhook in n8n

Add node to each workflow:

```
Node Type: HTTP Request
Method: POST
URL: https://[project].supabase.co/rest/v1/webhook_logs
Headers:
  - Authorization: Bearer [service-role-key]
  - apikey: [service-role-key]
  - Content-Type: application/json
Body:
{
  "webhook_name": "{{$workflow.name}}",
  "payload": "{{$json}}",
  "status": "success"
}
```

---

## Step 7.8: Scheduled Workflows

### Create Cron-Triggered Workflow

**Workflow: Daily Matching Report**

**Trigger:** Cron (every day at 9 AM)

**Steps:**
1. Get all open vacancies
2. Run matching for each vacancy
3. Compile report
4. Send summary email to internal team

**n8n Cron Configuration:**
- Node Type: Schedule Trigger
- Cron Expression: `0 9 * * *` (9 AM daily)
- Timezone: Europe/Amsterdam

---

## Deliverables Checklist

**Infrastructure:**
- [ ] n8n instance accessible and configured
- [ ] Supabase credentials added to n8n
- [ ] SMTP credentials configured (or Brevo)
- [ ] Webhook secrets generated and stored

**Webhooks:**
- [ ] Candidate created webhook configured
- [ ] Vacancy created webhook configured
- [ ] Unlock request webhook configured
- [ ] Activity logged webhook configured

**Workflows:**
- [ ] Welcome email workflow created and tested
- [ ] Vacancy matching notification workflow working
- [ ] Unlock request notification workflow working
- [ ] Segmentation export workflow working
- [ ] Daily matching report workflow scheduled

**Monitoring:**
- [ ] Error handling added to all workflows
- [ ] Webhook logs table created
- [ ] Error notifications configured
- [ ] Workflow execution history reviewed

**Documentation:**
- [ ] Workflow documentation created
- [ ] Webhook secrets documented (securely)
- [ ] Integration architecture diagram

---

## Testing

### Test Each Workflow

1. **Candidate Created:**
   ```sql
   INSERT INTO candidates (first_name, last_name, email)
   VALUES ('Test', 'Webhook', 'test-webhook@example.com');
   ```
   - Verify email received

2. **Vacancy Created:**
   ```sql
   INSERT INTO vacancies (company_id, title, branch_id, profession_id, status)
   VALUES ('[company-id]', 'Test Vacancy Webhook', '[branch-id]', '[profession-id]', 'open');
   ```
   - Verify matching runs
   - Verify email sent to agency

3. **Unlock Request:**
   ```sql
   INSERT INTO candidate_visibility (candidate_id, company_id, visibility_level)
   VALUES ('[candidate-id]', '[agency-id]', 'redacted');
   ```
   - Verify admin notification sent

4. **Check Logs:**
   ```sql
   SELECT * FROM webhook_logs ORDER BY created_at DESC LIMIT 10;
   ```

---

## Troubleshooting

### Issue: Webhook not firing

**Solution:**
- Check Supabase webhook configuration
- Verify n8n webhook URL is accessible (publicly)
- Check webhook secret matches
- Review Supabase logs

### Issue: Email not sending

**Solution:**
- Verify SMTP credentials
- Check firewall/port settings (587, 465)
- Test with Brevo fallback
- Check spam folder

### Issue: n8n execution fails

**Solution:**
- Check execution error in n8n UI
- Review node configuration
- Verify credentials are valid
- Check network connectivity

---

## Next Phase

Once Phase 7 is complete, proceed to **Phase 8: AVG/GDPR Compliance**.

**Handoff Requirements:**
- All n8n workflows tested and working
- Webhook delivery reliable
- Email sending configured
- Error monitoring in place
- Documentation complete
