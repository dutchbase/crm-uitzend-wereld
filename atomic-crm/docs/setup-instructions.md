# Phase 1 Setup Instructions

## Step 1: Fork Atomic CRM Repository

**Manual Step Required:**
1. Go to https://github.com/marmelab/atomic-crm
2. Click "Fork" button (top right)
3. Select your GitHub account
4. Wait for fork to complete

**After forking, provide your GitHub username so we can clone your fork.**

## Step 2: Prerequisites Status

### ✅ Installed
- Docker Desktop v28.0.4
- Docker Compose v2.34.0
- Git v2.45.2
- npm v11.6.2

### ⚠️ Needs Attention
- **Node.js:** Currently v20.18.0, plan recommends v22 LTS
  - **Action:** We can proceed with Node 20, but upgrade to v22 LTS recommended
  - **Download:** https://nodejs.org (select v22 LTS)

- **Make Utility:** Not installed
  - **Action:** We'll use npm scripts instead of `make` commands
  - **Alternative:** Install via Chocolatey: `choco install make`

## Step 3: Next Steps

Once you've forked the repository, we'll:
1. Clone your fork locally
2. Configure Git remotes
3. Set up local development environment
4. Configure Supabase projects
5. Deploy to Vercel staging
