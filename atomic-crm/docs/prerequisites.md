# Prerequisites Verification

## Status: In Progress

This document tracks the verification of required development tools for Phase 1.

## Required Tools

### Node.js
- **Required:** v22.x.x LTS
- **Current:** v20.18.0
- **Status:** ⚠️ Needs upgrade to v22 LTS
- **Action:** Install Node.js 22 LTS from https://nodejs.org
- **Note:** Atomic CRM may work with Node 20, but v22 is recommended for consistency

### npm
- **Required:** v10.x+
- **Current:** v11.6.2
- **Status:** ✅ Installed

### Docker Desktop
- **Required:** Not needed (using cloud Supabase)
- **Current:** v28.0.4
- **Status:** ✅ Installed (optional, not required)
- **Note:** We're using cloud Supabase, so local Docker setup is not needed

### Git
- **Required:** v2.x+
- **Current:** v2.45.2.windows.1
- **Status:** ✅ Installed

### Make Utility
- **Required:** For running `make` commands
- **Current:** Not found
- **Status:** ⚠️ Not installed
- **Action:** 
  - Option 1: Install via Chocolatey: `choco install make`
  - Option 2: Use WSL: `wsl make`
  - Option 3: Use npm scripts as alternative (recommended for Windows)

## Verification Commands

```bash
# Check versions
node --version    # Should output v22.x.x
npm --version     # Should output v10.x+
docker --version  # Should output Docker version X.X.X
git --version     # Should output git version 2.x.x
```

## Next Steps

1. Install Node.js 22 LTS
2. Install Make utility (or use npm scripts alternative)
3. Verify Docker Desktop is running
4. Proceed with repository fork and clone

## Notes

- Make utility is installed and working
- Docker Desktop is optional (we're using cloud Supabase, not local)
- Local Supabase setup is skipped in favor of cloud Supabase
