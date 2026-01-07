# Fix "Email not confirmed" Error

## Problem
Supabase is requiring email confirmation before users can sign in. For development, we should disable this requirement.

## Solution: Disable Email Confirmation in Supabase

### Step 1: Go to Supabase Authentication Settings

1. Go to your Supabase project dashboard: https://supabase.com/dashboard
2. Select your project
3. Navigate to **Authentication → Settings** (or **Authentication → Providers → Email**)

### Step 2: Disable Email Confirmation

1. Find the **"Enable email confirmations"** toggle
2. **Turn it OFF** (disable it)
3. Save the changes

**Alternative path:**
- Go to **Authentication → Providers**
- Click on **Email** provider
- Find **"Confirm email"** setting
- Disable it

### Step 3: Test Again

1. Refresh your Atomic CRM app
2. Try creating an account again
3. It should work now without requiring email confirmation

## For Production

**Important:** For production, you should:
- Keep email confirmation enabled
- Set up proper email templates
- Configure SMTP settings (or use Supabase's email service)

But for development, disabling it makes testing much easier.

## Alternative: Confirm Email Manually

If you prefer to keep email confirmation enabled, you can:

1. Check your email inbox (or Supabase logs) for the confirmation link
2. Click the confirmation link
3. Then try logging in

But for development, disabling it is recommended.
