# Fix "Invalid API key" Error

## Problem
The error "Invalid API key" (401) means your Supabase anon key is incorrect or not being loaded properly.

## Solution

### Step 1: Get the Correct Anon Key

1. Go to your Supabase project dashboard: https://supabase.com/dashboard
2. Select your project
3. Navigate to **Settings → API**
4. In the **Project API keys** section, find the **anon/public** key
5. Click the **eye icon** to reveal it (or copy button)
6. Copy the **entire key** - it should be a long JWT token starting with `eyJ`

### Step 2: Update .env.development

Edit the `.env.development` file in the `atomic-crm` directory:

```env
VITE_SUPABASE_URL=https://zxzkvljacwvialjqwbph.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...[full key here]
```

**Important:**
- The key should start with `eyJ` (not `eeyJ`)
- Copy the **entire key** - it's a long string
- No quotes around the key
- No extra spaces before or after
- Make sure there are no line breaks in the key

### Step 3: Restart the Dev Server

**Critical:** Vite only loads environment variables when it starts. You must restart the dev server:

1. Stop the current dev server (Ctrl+C in the terminal)
2. Start it again:
   ```bash
   npm run dev
   ```

### Step 4: Clear Browser Cache

1. Open your browser's developer tools (F12)
2. Right-click the refresh button
3. Select "Empty Cache and Hard Reload"
4. Or use Ctrl+Shift+R (Windows) / Cmd+Shift+R (Mac)

### Step 5: Verify in Browser Console

After restarting, check the browser console:

1. Open Developer Tools (F12)
2. Go to Console tab
3. Type: `import.meta.env.VITE_SUPABASE_ANON_KEY`
4. It should show your anon key (starting with `eyJ`)

If it shows `undefined`, the environment variable isn't loading.

## Common Issues

### Key starts with wrong characters
- ❌ `eeyJ...` (wrong)
- ✅ `eyJ...` (correct)

### Key is truncated
- Make sure you copied the entire key from Supabase dashboard
- JWT tokens are typically 200+ characters long

### Dev server not restarted
- Vite only reads `.env` files on startup
- Always restart after changing environment variables

### Wrong file location
- `.env.development` must be in the `atomic-crm` directory (project root)
- Not in `src/` or any subdirectory

### Extra whitespace
- Check for spaces before/after the key
- Check for line breaks in the middle of the key

## Verification

After fixing, you should see:
- No 401 errors in the console
- The signup form should work
- You can create an account successfully
