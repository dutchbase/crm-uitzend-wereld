# Phase 1: Foundation & Setup

**Duration:** 2 weeks  
**Prerequisites:** None (starting point)  
**Dependencies:** None

## Objectives

1. Establish local development environment
2. Fork and configure Atomic CRM repository
3. Set up Supabase projects (dev, staging, prod)
4. Deploy baseline Atomic CRM to Vercel staging
5. Verify all infrastructure components work together

## Success Criteria

- [ ] Atomic CRM runs locally with local Supabase
- [ ] Atomic CRM deployed to Vercel staging environment
- [ ] Three Supabase projects configured (dev, staging, prod)
- [ ] Git repository with proper branching strategy
- [ ] Development environment documentation complete

---

## Step 1.1: Local Development Environment Setup

### Prerequisites Check

Ensure the following are installed:

```bash
# Check Node version (must be 22 LTS)
node --version  # Should output v22.x.x

# Check npm version
npm --version

# Check Docker (required for local Supabase)
docker --version
docker-compose --version

# Check Make
make --version
```

**If missing:**
- Install Node 22 LTS from https://nodejs.org
- Install Docker Desktop from https://docker.com
- Install Make (Windows: via chocolatey or WSL)

### Clone Atomic CRM Repository

```bash
# Navigate to your workspace
cd "C:\Users\dutch\OneDrive\Bureaublad\Internet Nederland\crm"

# Fork the repository on GitHub first
# https://github.com/marmelab/atomic-crm
# Then clone YOUR fork

git clone https://github.com/[your-username]/atomic-crm.git
cd atomic-crm

# Add upstream remote for updates
git remote add upstream https://github.com/marmelab/atomic-crm.git
```

### Install Dependencies

```bash
# Install all dependencies
make install

# This will:
# - Install npm packages
# - Set up Supabase CLI
# - Initialize local Supabase instance
```

**Expected output:**
- `node_modules/` directory created
- Local Supabase Docker containers running
- `.env.development` file present

### Start Local Development Server

```bash
# Start everything
make start
```

**This starts:**
- Vite dev server (frontend) on http://localhost:5173
- Local Supabase on http://localhost:54323
- PostgreSQL database in Docker
- Inbucket email testing on http://localhost:54324

**Validation:**
1. Open http://localhost:5173
2. Should see Atomic CRM login screen
3. Create first user account
4. Verify you can access the dashboard

### Configure Git Workflow

```bash
# Create development branch
git checkout -b develop

# Push to your fork
git push -u origin develop

# Create feature branch template
git checkout -b feature/example-feature develop
git checkout develop
git branch -d feature/example-feature
```

**Branching Strategy:**
- `main` - production releases only
- `develop` - integration branch
- `feature/*` - new features
- `fix/*` - bug fixes
- `release/*` - release candidates

**Deliverable:** Git branching strategy documented in `docs/git-workflow.md`

---

## Step 1.2: Supabase Project Configuration

### Access Existing Supabase Account

1. Log in to https://supabase.com
2. Verify EU region is selected
3. Note your organization/workspace

### Create Three Projects

**Project 1: Development**
- Name: `atomic-crm-dev`
- Region: `eu-central-1` (Frankfurt) or `eu-west-1` (Ireland)
- Password: Generate strong password, store in password manager
- Plan: Free tier (sufficient for dev)

**Project 2: Staging**
- Name: `atomic-crm-staging`
- Region: Same as dev
- Password: Different from dev, store securely
- Plan: Free tier or Pro (if you need more resources)

**Project 3: Production**
- Name: `atomic-crm-prod`
- Region: Same as dev/staging
- Password: Different from dev/staging, store securely
- Plan: Pro (recommended for production)

### Configure Each Project

For EACH project (dev, staging, prod):

1. **Enable Backups**
   - Go to Database → Backups
   - Enable automatic backups
   - Set retention period (7 days minimum)

2. **Note Project Settings**
   - Project URL (e.g., `https://abc123.supabase.co`)
   - Anon key
   - Service role key (keep secure!)
   - Database password

3. **Create `.env` Files**

Create in project root:

**`.env.development`** (already exists, update with dev project):
```env
VITE_SUPABASE_URL=https://[your-dev-project].supabase.co
VITE_SUPABASE_ANON_KEY=[your-dev-anon-key]
```

**`.env.staging`** (create new):
```env
VITE_SUPABASE_URL=https://[your-staging-project].supabase.co
VITE_SUPABASE_ANON_KEY=[your-staging-anon-key]
```

**`.env.production`** (create new):
```env
VITE_SUPABASE_URL=https://[your-prod-project].supabase.co
VITE_SUPABASE_ANON_KEY=[your-prod-anon-key]
```

**Add to `.gitignore`:**
```
.env.staging
.env.production
.env.local
```

**Security Note:** Never commit service role keys or production credentials to Git!

### Install Supabase CLI

```bash
# Install Supabase CLI globally
npm install -g supabase

# Login to Supabase
supabase login

# Link to dev project
supabase link --project-ref [your-dev-project-ref]
```

**Project ref:** Found in Supabase dashboard URL or Settings → General

### Initialize Supabase Directory Structure

```bash
# Create migrations directory if not exists
mkdir -p supabase/migrations

# Generate initial migration from remote schema
supabase db pull
```

This creates a baseline migration from Atomic CRM's default schema.

**Deliverable:** Document Supabase project details in `docs/supabase-setup.md` (without sensitive keys)

---

## Step 1.3: Baseline Vercel Deployment

### Create Vercel Account

1. Sign up at https://vercel.com
2. Connect GitHub account
3. Import your forked atomic-crm repository

### Deploy Staging Environment

**Via Vercel Dashboard:**

1. Click "Import Project"
2. Select your `atomic-crm` repository
3. Configure:
   - **Framework Preset:** Vite
   - **Root Directory:** `.` (project root)
   - **Build Command:** `npm run build` (default)
   - **Output Directory:** `dist` (default)

4. **Environment Variables** (staging):
   - `VITE_SUPABASE_URL`: Your staging project URL
   - `VITE_SUPABASE_ANON_KEY`: Your staging anon key

5. **Deployment Settings:**
   - Production Branch: `main`
   - Create preview for branch: `develop` (this becomes staging)

6. Click "Deploy"

**Expected Result:**
- Staging URL: `https://atomic-crm-[random].vercel.app`
- Or custom: `https://staging.yourdomain.com` (if configured)

### Verify Deployment

1. Visit staging URL
2. Create test user account
3. Verify Supabase connection works
4. Test basic functionality:
   - Create a contact
   - Create a deal
   - Add a note
   - View activity timeline

### Configure Production Environment (Do Not Deploy Yet)

In Vercel dashboard:

1. Go to Project Settings → Environment Variables
2. Add production variables (but don't deploy):
   - `VITE_SUPABASE_URL`: Production URL
   - `VITE_SUPABASE_ANON_KEY`: Production anon key
   - Scope: Production only

**Note:** Production deployment happens in Phase 10.

### Configure Custom Domains (Optional)

If you have a domain:

1. Go to Project Settings → Domains
2. Add custom domain:
   - Staging: `staging.yourdomain.com`
   - Production: `crm.yourdomain.com` (add later)
3. Configure DNS records as instructed by Vercel

**Deliverable:** Document deployment URLs and process in `docs/deployment.md`

---

## Step 1.4: Development Tooling

### TypeScript Configuration

Verify `tsconfig.json` has strict mode enabled:

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true
  }
}
```

**If not already strict, update and fix any errors that arise.**

### Code Quality Tools

Atomic CRM already includes:
- ESLint
- Prettier
- Husky (Git hooks)

**Verify they work:**

```bash
# Run linter
npm run lint

# Run prettier
npm run format

# Check types
npm run type-check
```

**Fix any errors before proceeding.**

### Testing Setup

Atomic CRM uses Vitest. Verify:

```bash
# Run tests
npm run test

# Run tests in watch mode
npm run test:watch
```

**Expected:** All existing tests should pass.

### Create Documentation Structure

```bash
mkdir -p docs
```

Create the following documentation files:

**`docs/README.md`:**
```markdown
# Atomic CRM Customization Documentation

## Overview
Custom CRM platform for Internet Nederland based on Atomic CRM.

## Documentation Index
- [Development Setup](./development-setup.md)
- [Supabase Setup](./supabase-setup.md)
- [Deployment](./deployment.md)
- [Git Workflow](./git-workflow.md)
- [Architecture](./architecture.md)
```

**`docs/development-setup.md`:**
Document the setup process you just completed.

**`docs/architecture.md`:**
Initial architecture overview (will expand in later phases).

**Deliverable:** Complete documentation structure

---

## Step 1.5: Project Cleanup and Organization

### Update package.json

Add custom scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "build:staging": "vite build --mode staging",
    "build:production": "vite build --mode production",
    "preview": "vite preview",
    "test": "vitest",
    "lint": "eslint . --ext ts,tsx",
    "format": "prettier --write \"src/**/*.{ts,tsx}\"",
    "type-check": "tsc --noEmit",
    "supabase:start": "supabase start",
    "supabase:stop": "supabase stop",
    "supabase:status": "supabase status"
  }
}
```

### Create Development Checklist

**`docs/development-checklist.md`:**
```markdown
# Development Checklist

## Before Starting Work
- [ ] Pull latest from develop branch
- [ ] Create feature branch
- [ ] Review related documentation

## During Development
- [ ] Write tests for new features
- [ ] Update TypeScript types
- [ ] Follow code style guidelines
- [ ] Document complex logic

## Before Committing
- [ ] Run `npm run lint`
- [ ] Run `npm run type-check`
- [ ] Run `npm run test`
- [ ] Update documentation if needed

## Before Merging
- [ ] Code review completed
- [ ] All tests passing
- [ ] Staging deployment tested
- [ ] Documentation updated
```

---

## Validation & Testing

### Local Development Validation

**Test Checklist:**
- [ ] Local Supabase running (`supabase status` shows all services running)
- [ ] Frontend accessible at http://localhost:5173
- [ ] Can create user and log in
- [ ] Can create contact
- [ ] Can create deal
- [ ] Can add activity
- [ ] Database changes persist
- [ ] Hot reload works (make a change, see it update)

### Staging Deployment Validation

**Test Checklist:**
- [ ] Staging URL accessible
- [ ] HTTPS enabled (Vercel automatic)
- [ ] Can create user account
- [ ] Can log in
- [ ] Supabase connection works
- [ ] All Atomic CRM features work
- [ ] No console errors

### Development Environment Documentation

**Ensure documented:**
- [ ] How to start local development
- [ ] How to run tests
- [ ] How to deploy to staging
- [ ] How to access Supabase dashboards
- [ ] How to view logs
- [ ] Troubleshooting common issues

---

## Deliverables Checklist

- [ ] Local development environment running
- [ ] Git repository configured with branching strategy
- [ ] Three Supabase projects created and configured
- [ ] Baseline Atomic CRM deployed to Vercel staging
- [ ] Environment variables configured for all environments
- [ ] Documentation created:
  - [ ] Development setup guide
  - [ ] Supabase configuration guide
  - [ ] Deployment guide
  - [ ] Git workflow guide
  - [ ] Architecture overview
- [ ] Code quality tools configured and working
- [ ] Testing framework verified

---

## Troubleshooting

### Issue: Docker not starting on Windows

**Solution:**
1. Enable WSL 2
2. Install Docker Desktop for Windows
3. In Docker settings, enable WSL 2 backend

### Issue: Supabase CLI not linking to project

**Solution:**
```bash
# Get project ref from Supabase dashboard
# Settings → General → Reference ID

# Link with explicit project ref
supabase link --project-ref [your-project-ref]
```

### Issue: Port already in use

**Solution:**
```bash
# Kill process on port 5173 (Windows)
netstat -ano | findstr :5173
taskkill /PID [process-id] /F

# Or change port in vite.config.ts
```

### Issue: Vercel build fails

**Solution:**
1. Check build logs in Vercel dashboard
2. Verify `VITE_` prefix on environment variables
3. Test build locally: `npm run build`
4. Check for TypeScript errors

---

## Next Phase

Once Phase 1 is complete, proceed to **Phase 2: Database Schema Extensions**.

**Handoff Requirements:**
- Working local development environment
- Staging deployment accessible
- All documentation complete
- Supabase projects ready for schema migrations
