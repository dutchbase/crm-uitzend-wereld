# Apply Atomic CRM Migrations to Supabase

## Problem
The signup form doesn't work because the database schema hasn't been created yet. Atomic CRM needs its tables, triggers, and policies in your Supabase project.

## Solution: Apply Migrations

### Step 1: Install Supabase CLI (if not already installed)

```bash
npm install -g supabase
```

### Step 2: Login to Supabase

```bash
supabase login
```

This will open your browser to authenticate with Supabase.

### Step 3: Link to Your Project

You'll need your **Project Reference ID** from Supabase:

1. Go to your Supabase project dashboard
2. Navigate to **Settings → General**
3. Copy the **Reference ID** (it looks like: `abcdefghijklmnop`)

Then link:

```bash
supabase link --project-ref [your-project-ref]
```

You'll be prompted for your database password (the one you set when creating the project).

### Step 4: Apply Migrations

Apply all Atomic CRM migrations to your database:

```bash
supabase db push
```

This will:
- Create all required tables (contacts, deals, companies, sales, etc.)
- Set up Row Level Security policies
- Create triggers for user management
- Create views and functions

### Step 5: Deploy Edge Functions (Optional but Recommended)

Atomic CRM uses edge functions for user management:

```bash
supabase functions deploy
```

### Step 6: Verify Setup

1. Go to your Supabase dashboard → **Table Editor**
2. You should see tables like:
   - `sales`
   - `contacts`
   - `deals`
   - `companies`
   - `contactNotes`
   - `dealNotes`
   - `tags`
   - etc.

### Step 7: Test Signup Again

1. Refresh your Atomic CRM app (http://localhost:5173)
2. Try creating an account again
3. It should work now!

## Troubleshooting

### "Project not found" error
- Double-check your project reference ID
- Ensure you're logged in: `supabase login`

### "Database password incorrect"
- Use the password you set when creating the Supabase project
- If you forgot it, you can reset it in Supabase dashboard → Settings → Database

### "Permission denied" errors
- Ensure you're using the correct project reference ID
- Check that your Supabase account has access to the project

### Migrations fail with syntax errors
- Check Supabase dashboard → Logs for detailed error messages
- Some migrations might need to be run in order (they should be numbered)

## What the Migrations Create

The migrations set up:

1. **Tables:**
   - `sales` - User accounts (linked to auth.users)
   - `contacts` - Contact management
   - `deals` - Deal/pipeline management
   - `companies` - Company information
   - `tags` - Tagging system
   - `contactNotes`, `dealNotes` - Notes and activity

2. **Triggers:**
   - Automatically creates `sales` record when user signs up
   - Syncs user data between `auth.users` and `sales` table

3. **Row Level Security (RLS):**
   - Policies for data access control
   - Ensures users can only see their own data (or data they're allowed to see)

4. **Views:**
   - `init_state` - Checks if system is initialized
   - `contacts_summary` - Aggregated contact data

5. **Functions:**
   - User management functions
   - Contact merging functions

## After Migrations

Once migrations are applied:
- The signup form will work
- You can create the first user account
- The first user will automatically be an administrator
- Subsequent users must be created by administrators
