# Email Templates Configuration

This document explains how to configure email templates for the CRM application. These templates are used for authentication emails sent by Supabase.

## Available Templates

The CRM uses the following email templates (located in `atomic-crm/supabase/templates/`):

| Template | Purpose | Languages |
|----------|---------|-----------|
| `invite.html` | User invitation email | English |
| `invite.nl.html` | User invitation email | Dutch |
| `recovery.html` | Password recovery email | English |
| `recovery.nl.html` | Password recovery email | Dutch |

## Configuring Email Templates in Supabase

### Local Development

When running Supabase locally, the templates are automatically used from the `supabase/templates/` folder based on the configuration in `supabase/config.toml`.

### Production (Supabase Dashboard)

To configure email templates in your production Supabase project:

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Email Templates**
3. Select the template type (Invite, Recovery, etc.)
4. Copy the content from the appropriate `.html` file
5. Paste it into the template editor
6. Save the changes

### Switching to Dutch Templates

To use Dutch templates for all users:

1. Open each template type in the Supabase dashboard
2. Replace the English content with the content from the corresponding `.nl.html` file
3. Save the changes

Example for the invite template:
- Copy content from `atomic-crm/supabase/templates/invite.nl.html`
- Paste into the "Invite User" template in Supabase

### Bilingual Setup (Advanced)

Supabase doesn't natively support per-user language email templates. If you need bilingual emails:

**Option 1: Include both languages in one template**
You can modify the templates to include both English and Dutch text:

```html
<p>Hello / Hallo {{ .Data.first_name }},</p>
<p>
  You've been invited to join... / Je bent uitgenodigd om...
</p>
```

**Option 2: Use a custom email service**
For full multilingual support, consider using an external email service (like SendGrid, Mailgun, or Postmark) that supports template localization.

## Template Variables

Supabase templates use Go templating syntax. Available variables:

| Variable | Description |
|----------|-------------|
| `{{ .Email }}` | User's email address |
| `{{ .ConfirmationURL }}` | Confirmation link |
| `{{ .Data.first_name }}` | User's first name (if provided) |
| `{{ .Data.last_name }}` | User's last name (if provided) |

## Testing Email Templates

1. In development, use Supabase's Inbucket service to view sent emails
2. Run `supabase start` and go to `http://localhost:54324` (Inbucket UI)
3. Trigger a password reset or user invite to see the email

## Custom Styling

The templates use inline CSS for maximum email client compatibility. When modifying styles:

- Use inline styles or `<style>` tags in the `<head>`
- Test with multiple email clients (Gmail, Outlook, Apple Mail)
- Avoid external CSS files or complex CSS features
