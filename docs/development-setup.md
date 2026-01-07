# Development Setup Guide

## Overview
This guide walks you through setting up the local development environment for Atomic CRM customization.

## Prerequisites
See [Prerequisites](./prerequisites.md) for required tools and versions.

## Step 1: Fork and Clone Repository

1. Fork the Atomic CRM repository on GitHub:
   - Go to https://github.com/marmelab/atomic-crm
   - Click "Fork" button
   - Select your GitHub account

2. Clone your fork:
   ```bash
   cd "C:\Users\dutch\OneDrive\Bureaublad\Internet Nederland\crm"
   git clone https://github.com/[your-username]/atomic-crm.git
   cd atomic-crm
   ```

3. Configure remotes:
   ```bash
   git remote add upstream https://github.com/marmelab/atomic-crm.git
   git checkout -b develop
   git push -u origin develop
   ```

## Step 2: Install Dependencies

**Note:** If `make` is not available, use npm scripts instead.

```bash
# Install dependencies
npm install

# Initialize Supabase (if using make)
make install

# Or manually:
npm install -g supabase
supabase init
```

## Step 3: Start Local Development

1. Start Docker Desktop (required for local Supabase)

2. Start development environment:
   ```bash
   # Using make
   make start
   
   # Or manually:
   supabase start
   npm run dev
   ```

3. Access the application:
   - Frontend: http://localhost:5173
   - Supabase API: http://localhost:54323
   - Inbucket (email testing): http://localhost:54324

## Step 4: Verify Setup

1. Open http://localhost:5173
2. Create a test user account
3. Verify you can:
   - Log in
   - Create a contact
   - Create a deal
   - Add a note

## Troubleshooting

### Docker not starting
- Ensure Docker Desktop is running
- Check WSL 2 backend is enabled (Windows)
- Verify Docker service is running: `docker ps`

### Port conflicts
- Change ports in `vite.config.ts` or Supabase config
- Check what's using the port: `netstat -ano | findstr :5173`

### Supabase CLI errors
- Ensure Supabase CLI is installed: `supabase --version`
- Login: `supabase login`
- Link project: `supabase link --project-ref [project-ref]`

## Next Steps
- Configure Supabase projects (see [Supabase Setup](./supabase-setup.md))
- Set up environment variables
- Deploy to staging (see [Deployment](./deployment.md))
