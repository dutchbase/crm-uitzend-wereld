# Deployment Guide

## Overview
This guide covers deploying Atomic CRM to Vercel staging and production environments.

## Environments

| Environment | URL | Database | Branch | Purpose |
|-------------|-----|----------|--------|---------|
| Development | http://localhost:5173 | Local Supabase | feature/* | Local development |
| Staging | https://[project].vercel.app | Supabase Staging | develop | Testing & QA |
| Production | https://[custom-domain] | Supabase Production | main | Live system |

## Prerequisites
- Vercel account connected to GitHub
- Supabase projects created (dev, staging, prod)
- Environment variables configured

## Staging Deployment

### Step 1: Configure Vercel Project
1. Go to https://vercel.com
2. Import your GitHub repository
3. Configure project:
   - Framework: Vite
   - Root Directory: `.`
   - Build Command: `npm run build`
   - Output Directory: `dist`

### Step 2: Set Environment Variables
In Vercel dashboard → Settings → Environment Variables:

**Staging (develop branch):**
- `VITE_SUPABASE_URL` - Staging Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Staging anon key

**Production (main branch):**
- `VITE_SUPABASE_URL` - Production Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Production anon key

### Step 3: Deploy
1. Push to `develop` branch
2. Vercel automatically creates preview deployment
3. Verify deployment in Vercel dashboard
4. Test staging URL

### Step 4: Verify Deployment
- [ ] Staging URL accessible
- [ ] HTTPS working
- [ ] Can create user account
- [ ] Can log in
- [ ] Supabase connection works
- [ ] No console errors

## Production Deployment

**Note:** Production deployment happens in Phase 10. This section documents the process.

### Step 1: Pre-Deployment Checklist
- [ ] All tests passing
- [ ] Staging tested and approved
- [ ] Production environment variables set
- [ ] Database migrations applied
- [ ] Backup strategy in place

### Step 2: Deploy to Production
1. Merge `develop` to `main` branch
2. Vercel automatically deploys to production
3. Monitor deployment logs
4. Verify production URL

### Step 3: Post-Deployment
- [ ] Smoke test production
- [ ] Verify monitoring/alerting
- [ ] Check error logs
- [ ] Verify backups running

## Custom Domain Setup

### Add Domain in Vercel
1. Go to Project Settings → Domains
2. Add custom domain
3. Configure DNS records as instructed
4. Wait for SSL certificate (automatic)

### DNS Configuration
- Add CNAME record pointing to Vercel
- Or use A record (if provided by Vercel)

## Troubleshooting

### Build Failures
- Check build logs in Vercel dashboard
- Verify environment variables are set
- Test build locally: `npm run build`
- Check for TypeScript errors

### Environment Variable Issues
- Ensure `VITE_` prefix on all variables
- Verify values are correct
- Check variable scope (staging vs production)

### Supabase Connection Errors
- Verify Supabase URL and keys
- Check Supabase project is active
- Verify RLS policies allow access
- Check CORS settings in Supabase

## Rollback Procedure
1. Go to Vercel dashboard → Deployments
2. Find previous working deployment
3. Click "..." → "Promote to Production"
4. Verify rollback successful

## Monitoring
- Vercel Analytics (if enabled)
- Supabase Dashboard → Logs
- Error tracking (Sentry - future)
- Uptime monitoring (future)
