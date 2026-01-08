# Phase 10: Deployment & Documentation

**Duration:** 1 week  
**Prerequisites:** Phase 9 complete (testing approved)  
**Dependencies:** All previous phases must be complete

## Objectives

1. Deploy to Vercel production environment
2. Migrate data to production Supabase
3. Set up monitoring and alerting
4. Configure backups and disaster recovery
5. Create user documentation
6. Create technical documentation
7. Conduct team training
8. Go-live and post-launch support

## Success Criteria

- [ ] Production deployment successful
- [ ] Production database migrated and validated
- [ ] Monitoring and alerts configured
- [ ] Backups verified
- [ ] User documentation complete
- [ ] Technical documentation complete
- [ ] Team trained
- [ ] Go-live checklist complete
- [ ] 1 week of stable operation

---

## Overview of Deployment Strategy

**Deployment Approach:** Blue-green deployment (staged rollout)

**Stages:**
1. Deploy to production (inactive)
2. Migrate data to production database
3. Smoke test production
4. Switch DNS/traffic to production
5. Monitor for 24 hours
6. Rollback plan ready

---

## Step 10.1: Pre-Deployment Checklist

### Verify Prerequisites

- [ ] All Phase 9 tests passed
- [ ] Test report approved
- [ ] No critical or high-priority bugs remaining
- [ ] Security audit complete
- [ ] Performance benchmarks met
- [ ] Backup of staging database created
- [ ] Rollback plan documented

### Production Environment Preparation

**Supabase Production Project:**
- [ ] Project created (EU region)
- [ ] Backups enabled (point-in-time recovery)
- [ ] Database password secured
- [ ] Service role key secured
- [ ] Custom domain configured (optional)

**Vercel Production Setup:**
- [ ] Production branch configured (main)
- [ ] Environment variables set
- [ ] Custom domain configured (optional)
- [ ] SSL/TLS verified

---

## Step 10.2: Database Migration to Production

### Backup Staging Database

```bash
# Export staging database
supabase db dump --db-url [staging-connection-string] > staging-backup.sql

# Store backup securely
cp staging-backup.sql backups/staging-$(date +%Y%m%d).sql
```

### Apply Migrations to Production

```bash
# Link to production project
supabase link --project-ref [production-project-ref]

# Apply all migrations
supabase db push

# Verify migrations applied
supabase migration list
```

**Expected output:**
```
✓ All migrations applied successfully
```

### Migrate Data to Production

**Option 1: Using Migration Scripts (Phase 4)**

```bash
# Update .env.production with production credentials
# Run migration scripts targeting production
node migration/scripts/04-load-data.js
```

**Option 2: Database Dump & Restore**

```bash
# Dump data from staging (schema-only migrations already applied)
pg_dump --data-only --exclude-table=auth.users [staging-url] > data-dump.sql

# Restore to production
psql [production-url] < data-dump.sql
```

### Validate Production Data

```sql
-- Check record counts
SELECT 
  (SELECT COUNT(*) FROM candidates) as candidates_count,
  (SELECT COUNT(*) FROM crm_companies) as companies_count,
  (SELECT COUNT(*) FROM vacancies) as vacancies_count,
  (SELECT COUNT(*) FROM crm_activities) as activities_count;

-- Verify RLS policies active
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND rowsecurity = true;

-- Spot-check data integrity
SELECT * FROM candidates_full LIMIT 10;
SELECT * FROM crm_companies;
```

**Validation Checklist:**
- [ ] Record counts match staging
- [ ] RLS policies enabled
- [ ] Sample queries return expected data
- [ ] Foreign key relationships intact
- [ ] No orphaned records

---

## Step 10.3: Deploy Frontend to Production

### Build Production Bundle

```bash
# In project root
npm run build:production

# Verify build output
ls -lh dist/
```

**Check for:**
- [ ] No build errors
- [ ] Output size reasonable (< 5MB)
- [ ] Source maps generated (optional)

### Deploy to Vercel

**Via Vercel Dashboard:**
1. Go to Atomic CRM project
2. Settings → Domains
3. Add production domain (if custom)
4. Deployments → Deploy
5. Select `main` branch
6. Deploy

**Or via CLI:**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to production
vercel --prod

# Verify deployment
vercel inspect [deployment-url]
```

**Expected output:**
```
✓ Production deployment successful
URL: https://crm.internetnederland.nl
```

### Smoke Test Production

**Test Checklist:**
- [ ] Production URL accessible
- [ ] HTTPS working (valid SSL certificate)
- [ ] Can create user account
- [ ] Can log in
- [ ] Dashboard loads
- [ ] Candidates page loads
- [ ] Can create candidate
- [ ] Redaction works
- [ ] Matching works
- [ ] Webhooks fire (check n8n)

**If any test fails:** DO NOT proceed. Investigate and fix before continuing.

---

## Step 10.4: Configure Monitoring & Alerting

### Set Up Error Tracking (Sentry)

**Install Sentry:**
```bash
npm install @sentry/react @sentry/vite-plugin
```

**Configure Sentry:**

`src/lib/sentry.ts`:
```typescript
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: 0.1,
  integrations: [
    new Sentry.BrowserTracing(),
    new Sentry.Replay({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
});
```

**Add to main.tsx:**
```typescript
import './lib/sentry';
```

### Set Up Uptime Monitoring

**Options:**
- UptimeRobot (free tier available)
- Pingdom
- Better Uptime

**Configuration:**
- **URL:** https://crm.internetnederland.nl
- **Interval:** 5 minutes
- **Alert:** Email + SMS on downtime
- **Contacts:** admin@internetnederland.nl

### Supabase Monitoring

**In Supabase Dashboard:**
1. Go to Logs
2. Enable query logging
3. Set up alert rules:
   - Database CPU > 80%
   - Database connections > 90% of limit
   - API error rate > 5%

**Alert destinations:**
- Email: devteam@internetnederland.nl
- Webhook: (optional) Slack/Discord

### Vercel Analytics

**Enable in Vercel Dashboard:**
1. Project Settings → Analytics
2. Enable Web Analytics
3. Enable Speed Insights

**Metrics to monitor:**
- Core Web Vitals (LCP, FID, CLS)
- Traffic patterns
- Error rates
- Geographic distribution

---

## Step 10.5: Backup & Disaster Recovery

### Verify Supabase Backups

**In Supabase Dashboard:**
- Database → Backups
- Verify daily backups enabled
- Test point-in-time recovery (if enabled)

**Backup schedule:**
- **Daily:** Automatic (7-day retention)
- **Weekly:** Manual snapshot (30-day retention)
- **Monthly:** Exported dump stored off-site

### Create Backup Script

`scripts/backup-production.sh`:
```bash
#!/bin/bash

# Production backup script
DATE=$(date +%Y%m%d-%H%M%S)
BACKUP_DIR="backups/production"
SUPABASE_URL="[production-db-url]"

mkdir -p $BACKUP_DIR

# Dump database
pg_dump $SUPABASE_URL > "$BACKUP_DIR/backup-$DATE.sql"

# Compress
gzip "$BACKUP_DIR/backup-$DATE.sql"

# Upload to cloud storage (optional)
# aws s3 cp "$BACKUP_DIR/backup-$DATE.sql.gz" s3://your-bucket/

echo "Backup complete: backup-$DATE.sql.gz"
```

**Schedule weekly backups** (cron or scheduled task)

### Document Disaster Recovery Procedure

`docs/disaster-recovery.md`:
```markdown
# Disaster Recovery Procedure

## Severity Levels

### P0 - Critical Outage (Complete system down)
**Response Time:** Immediate  
**Procedure:**
1. Check Vercel status (https://vercel.com/status)
2. Check Supabase status (https://status.supabase.com)
3. If service provider issue: Wait for resolution
4. If application issue:
   - Revert to last known good deployment
   - Investigate error logs
   - Apply hotfix if identified

### P1 - Major Degradation (Partial functionality down)
**Response Time:** 1 hour  
**Procedure:**
1. Identify affected feature
2. Check error logs (Sentry, Supabase logs)
3. Apply temporary workaround if possible
4. Deploy fix within 4 hours

### P2 - Minor Issue (Non-critical feature impaired)
**Response Time:** 4 hours  
**Procedure:**
1. Log issue
2. Schedule fix for next deployment
3. Notify affected users

## Database Restore

### From Supabase Backup (preferred)
1. Supabase Dashboard → Backups
2. Select backup point
3. Click "Restore"
4. Verify data after restore

### From Manual Backup
```bash
# Restore from SQL dump
psql [production-url] < backups/backup-YYYYMMDD.sql
```

## Rollback Deployment

### Vercel Rollback
1. Vercel Dashboard → Deployments
2. Find last known good deployment
3. Click "..." → Promote to Production
4. Verify rollback successful

## Contact List

- **On-call Engineer:** [Phone]
- **Database Admin:** [Phone]
- **Supabase Support:** support@supabase.io
- **Vercel Support:** https://vercel.com/support
```

---

## Step 10.6: User Documentation

### Create User Guide

`docs/user-guide.md`:

```markdown
# Atomic CRM User Guide

## Table of Contents
1. Getting Started
2. Managing Candidates
3. Managing Vacancies
4. Matching Candidates to Vacancies
5. Activity Logging
6. Data Export
7. FAQs

## 1. Getting Started

### Logging In
1. Go to https://crm.internetnederland.nl
2. Enter your email and password
3. Click "Sign In"

### Your Dashboard
After logging in, you'll see:
- Recent activity
- Quick stats (candidates, vacancies, matches)
- Upcoming tasks

## 2. Managing Candidates

### Adding a New Candidate
1. Click "Candidates" in the sidebar
2. Click "Add Candidate" button
3. Fill in candidate details:
   - First Name (required)
   - Last Name (required)
   - Email or Phone (at least one required)
   - Location
   - Availability
   - Hourly Rate
4. Select branches and professions
5. Add tags (optional)
6. Click "Save"

### Viewing Candidates
- **List View:** Shows all candidates you have access to
- **Filters:** Use filters to narrow results:
  - Search by name or email
  - Filter by branch
  - Filter by profession
  - Filter by status

### Candidate Detail View
Click on a candidate to see:
- Full profile information
- Activity timeline
- Associated vacancies (if matched)
- Notes and call logs

### Logging Activity
1. Open candidate detail
2. Click "Log Activity" button
3. Select activity type (call, email, note, meeting)
4. Enter summary and description
5. Click "Save"

## 3. Managing Vacancies

### Creating a Vacancy
1. Click "Vacancies" in sidebar
2. Click "Add Vacancy"
3. Fill in details:
   - Title (required)
   - Branch and profession
   - Location
   - Rate range
   - Start and end dates
   - Number of positions required
4. Click "Save"

### Running Matching
1. Open vacancy detail
2. Click "Run Matching"
3. View matched candidates with scores
4. Export results or select candidates

## 4. Data Export

### Exporting Candidates to CSV
1. Go to Candidates list
2. Apply any filters needed
3. Click "Export CSV"
4. File downloads automatically

### GDPR Data Export
1. Open candidate detail
2. Click "..." → "GDPR Export"
3. Download JSON file with all candidate data

## 5. FAQs

**Q: Why can't I see a candidate's email address?**  
A: You may be viewing a redacted candidate. Request unlock from your administrator.

**Q: How do I request access to a redacted candidate?**  
A: Open the candidate detail and click "Request Unlock".

**Q: How long are candidates retained?**  
A: Active candidates indefinitely. Deleted candidates are retained for 90 days then permanently removed.

**Q: Who can I contact for support?**  
A: Email support@internetnederland.nl
```

### Create Video Tutorials (Optional)

**Recommended topics:**
1. Platform overview (5 min)
2. Adding and managing candidates (10 min)
3. Running matching and selecting candidates (8 min)
4. Activity logging and notes (5 min)

**Tools:** Loom, ScreenFlow, or Camtasia

---

## Step 10.7: Technical Documentation

### Update README

`README.md`:
```markdown
# Atomic CRM - Internet Nederland

Production-ready CRM platform for candidate management, matching, and recruitment automation.

## Tech Stack
- **Frontend:** React (Vite), shadcn/ui, TailwindCSS
- **Backend:** Supabase (PostgreSQL, Auth, Storage)
- **Deployment:** Vercel (frontend), Supabase Cloud (backend)
- **Automation:** n8n

## Environments

| Environment | URL | Database | Branch |
|-------------|-----|----------|--------|
| Production | https://crm.internetnederland.nl | Supabase Prod | main |
| Staging | https://staging-crm.vercel.app | Supabase Staging | develop |
| Development | http://localhost:5173 | Local Supabase | feature/* |

## Quick Start

See [docs/development-setup.md](docs/development-setup.md)

## Documentation

- [User Guide](docs/user-guide.md)
- [Development Setup](docs/development-setup.md)
- [Architecture](docs/architecture.md)
- [API Documentation](docs/api.md)
- [Deployment](docs/deployment.md)
- [Disaster Recovery](docs/disaster-recovery.md)

## Support

- Email: support@internetnederland.nl
- Issues: Create GitHub issue
```

### Create Runbook

`docs/runbook.md`:
```markdown
# Operations Runbook

## Daily Tasks
- [ ] Check error logs in Sentry
- [ ] Review Supabase query performance
- [ ] Verify backups completed

## Weekly Tasks
- [ ] Review user feedback
- [ ] Check system performance metrics
- [ ] Update dependencies (if needed)

## Monthly Tasks
- [ ] Security audit
- [ ] Review access logs
- [ ] Database cleanup (archived records)

## Common Operations

### Unlock Candidate for Agency
1. Log in as Admin
2. Navigate to unlock requests
3. Review request details
4. Click "Approve"

### Add New User
1. Supabase Dashboard → Authentication → Users
2. Click "Invite User"
3. Enter email
4. Assign role in user_roles table

### View Audit Logs
```sql
SELECT * FROM audit_log 
WHERE table_name = 'candidates'
ORDER BY changed_at DESC
LIMIT 100;
```

### Troubleshooting

**Issue: Matching not returning results**
- Check vacancy has branch and profession set
- Verify candidates exist in that branch/profession
- Check RLS policies aren't blocking results

**Issue: Webhook not firing**
- Check Supabase webhook configuration
- Verify n8n webhook URL accessible
- Check webhook_logs table for errors

**Issue: User can't log in**
- Verify user account exists in Supabase Auth
- Check user has role assigned in user_roles table
- Verify email confirmed
```

---

## Step 10.8: Team Training

### Training Plan

**Session 1: Platform Overview (1 hour)**
- System architecture
- User roles and permissions
- Key features demonstration

**Session 2: Candidate Management (1.5 hours)**
- Adding candidates
- Data enrichment
- Activity logging
- Redaction and unlocking

**Session 3: Vacancy & Matching (1 hour)**
- Creating vacancies
- Running matching
- Understanding match scores
- Selecting candidates

**Session 4: Admin Functions (1 hour, admin-only)**
- User management
- Taxonomy management
- GDPR operations
- System monitoring

### Training Materials

- [ ] PowerPoint presentation
- [ ] User guide (PDF)
- [ ] Video tutorials
- [ ] Sandbox environment for practice

---

## Step 10.9: Go-Live

### Go-Live Checklist

**T-1 Week:**
- [ ] All testing complete
- [ ] Documentation finalized
- [ ] Team trained
- [ ] Monitoring configured
- [ ] Backups verified

**T-1 Day:**
- [ ] Final smoke test
- [ ] Backup production database
- [ ] Alert team of go-live
- [ ] Schedule downtime (if needed)

**Go-Live Day:**
- [ ] 9:00 AM - Deploy to production
- [ ] 9:30 AM - Smoke test production
- [ ] 10:00 AM - Notify users system is live
- [ ] 10:00 AM - Begin monitoring
- [ ] 12:00 PM - Check-in (any issues?)
- [ ] 5:00 PM - End of day review

**T+1 Day:**
- [ ] Review metrics (errors, performance)
- [ ] Check user feedback
- [ ] Address any urgent issues

**T+1 Week:**
- [ ] Retrospective meeting
- [ ] Document lessons learned
- [ ] Plan next iteration

### Communication Plan

**Stakeholders to notify:**
- Internal team (all users)
- External agencies (if applicable)
- Management
- IT/Support team

**Communication template:**
```
Subject: Atomic CRM Launch - [Date]

Dear Team,

We're excited to announce the launch of our new Atomic CRM platform on [date].

What's New:
- Modern candidate management
- Advanced matching algorithm
- Improved security and permissions
- GDPR-compliant data handling

Access:
- URL: https://crm.internetnederland.nl
- Your login credentials have been sent separately
- User guide: [link]

Support:
- Email: support@internetnederland.nl
- Training sessions: [schedule]

Thank you for your patience during development.

Best regards,
[Your Name]
```

---

## Step 10.10: Post-Launch Support

### Support Plan (First 2 Weeks)

**Coverage:**
- **Week 1:** Extended support (8 AM - 8 PM)
- **Week 2:** Normal support (9 AM - 5 PM)
- **After Week 2:** Standard support

**Support Channels:**
- Email: support@internetnederland.nl
- Phone: [Number] (urgent only)
- Slack: #crm-support (internal)

**Response SLAs:**
- **P0 (Critical):** 1 hour
- **P1 (High):** 4 hours
- **P2 (Medium):** 1 business day
- **P3 (Low):** 3 business days

### Issue Tracking

Use GitHub Issues or Jira to track:
- Bug reports
- Feature requests
- User feedback
- Technical debt

---

## Deliverables Checklist

**Deployment:**
- [ ] Production deployment successful
- [ ] Data migrated and validated
- [ ] Smoke tests passed

**Monitoring:**
- [ ] Error tracking configured (Sentry)
- [ ] Uptime monitoring active
- [ ] Supabase alerts configured
- [ ] Analytics enabled

**Backup & Recovery:**
- [ ] Backups verified
- [ ] Disaster recovery plan documented
- [ ] Rollback procedure tested

**Documentation:**
- [ ] User guide complete
- [ ] Technical documentation updated
- [ ] Runbook created
- [ ] API documentation generated

**Training:**
- [ ] Team trained
- [ ] Training materials created
- [ ] Sandbox environment provided

**Go-Live:**
- [ ] Go-live checklist complete
- [ ] Stakeholders notified
- [ ] Support plan activated

---

## Success Metrics

**Track for First Month:**
- Daily active users
- Error rate (target: < 1%)
- Average response time (target: < 500ms)
- User feedback score
- Support ticket volume
- Feature adoption rate

**Review after 30 days:**
- System stability
- User satisfaction
- Performance vs. benchmarks
- Plan for iteration 2

---

## Conclusion

**Congratulations!** The Atomic CRM platform is now live in production.

**Next Steps:**
1. Monitor system closely for first week
2. Collect user feedback
3. Plan iteration 2 features
4. Continuous improvement

**Contact:**
For questions about this deployment plan, contact [Your Name] at [email].
