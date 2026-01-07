# Supabase Setup Guide

## Overview
This guide covers setting up and configuring Supabase projects for development, staging, and production environments.

## Project Structure

### Three Environments
1. **Development** (`atomic-crm-dev`)
   - Region: EU (eu-central-1 or eu-west-1)
   - Tier: Free (sufficient for development)
   - Purpose: Local development and testing

2. **Staging** (`atomic-crm-staging`)
   - Region: EU (same as dev)
   - Tier: Free or Pro
   - Purpose: Pre-production testing

3. **Production** (`atomic-crm-prod`)
   - Region: EU (same as dev/staging)
   - Tier: Pro (recommended)
   - Purpose: Live production system

## Creating Projects

### Step 1: Create Development Project
1. Go to https://supabase.com
2. Click "New Project"
3. Configure:
   - Name: `atomic-crm-dev`
   - Database Password: Generate strong password (store securely)
   - Region: EU Central (Frankfurt) or EU West (Ireland)
   - Plan: Free
4. Wait for project creation (~2 minutes)

### Step 2: Create Staging Project
Repeat Step 1 with:
- Name: `atomic-crm-staging`
- Different password
- Same region

### Step 3: Create Production Project
Repeat Step 1 with:
- Name: `atomic-crm-prod`
- Different password
- Same region
- Plan: Pro (recommended)

## Configuration

### Enable Backups
For each project:
1. Go to Database → Backups
2. Enable automatic backups
3. Set retention: 7 days minimum (Pro tier allows longer)

### Get Project Credentials
For each project:
1. Go to Settings → API
2. Note:
   - Project URL (e.g., `https://abc123.supabase.co`)
   - Anon key (public, safe for frontend)
   - Service role key (keep secret!)

### Store Credentials Securely
- Use password manager
- Never commit to Git
- Document structure (not values) in this file

## Supabase CLI Setup

### Install CLI
```bash
npm install -g supabase
```

### Login
```bash
supabase login
```

### Link to Development Project
```bash
# Get project ref from Supabase dashboard
# Settings → General → Reference ID

supabase link --project-ref [your-dev-project-ref]
```

### Initialize Migrations
```bash
# Create migrations directory
mkdir -p supabase/migrations

# Generate baseline migration from Atomic CRM schema
supabase db pull
```

## Environment Variables

### Development (`.env.development`)
```env
VITE_SUPABASE_URL=https://[dev-project].supabase.co
VITE_SUPABASE_ANON_KEY=[dev-anon-key]
```

### Staging (`.env.staging`)
```env
VITE_SUPABASE_URL=https://[staging-project].supabase.co
VITE_SUPABASE_ANON_KEY=[staging-anon-key]
```

### Production (`.env.production`)
```env
VITE_SUPABASE_URL=https://[prod-project].supabase.co
VITE_SUPABASE_ANON_KEY=[prod-anon-key]
```

**Security:** Add these files to `.gitignore`!

## Database Migrations

### Create Migration
```bash
supabase migration new [migration-name]
```

### Apply Migration
```bash
# To development
supabase db push

# To specific project
supabase db push --project-ref [project-ref]
```

### Rollback Migration
```bash
supabase migration repair --status reverted [migration-name]
```

## Local Development

### Start Local Supabase
```bash
supabase start
```

This starts:
- PostgreSQL database
- Supabase API
- Auth service
- Storage service
- Inbucket (email testing)

### Stop Local Supabase
```bash
supabase stop
```

### Check Status
```bash
supabase status
```

## Security Best Practices

1. **Never commit service role keys**
   - Service role keys bypass RLS
   - Keep in password manager only

2. **Use RLS policies**
   - All tables should have RLS enabled
   - Policies enforce access control

3. **Regular backups**
   - Enable automatic backups
   - Test restore procedures

4. **Monitor usage**
   - Check API usage in dashboard
   - Set up alerts for unusual activity

## Troubleshooting

### CLI not linking
- Verify project ref is correct
- Check you're logged in: `supabase login`
- Try: `supabase link --project-ref [ref] --password [db-password]`

### Migration errors
- Check migration syntax
- Verify database connection
- Review Supabase logs

### Connection issues
- Verify project URL is correct
- Check anon key matches
- Verify project is active (not paused)

## Next Steps
- Set up Row Level Security (Phase 3)
- Create database schema (Phase 2)
- Configure authentication
