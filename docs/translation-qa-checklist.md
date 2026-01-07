# Translation QA Checklist

This checklist helps verify that the Dutch translation implementation is working correctly.

## Pre-Testing Setup

- [ ] Database migration `20260107120000_add_preferred_locale.sql` has been applied
- [ ] Application has been rebuilt (`npm run build` or `npm run dev`)
- [ ] Browser cache is cleared

## Language Selection Tests

### Settings Page Language Selector
- [ ] Navigate to Settings page
- [ ] Language card is visible with "Language / Taal" heading
- [ ] Dropdown shows both "English" and "Nederlands" options
- [ ] Selecting "Nederlands" immediately changes the UI language
- [ ] Selecting "English" immediately changes the UI back
- [ ] Success notification appears after language change

### Language Persistence
- [ ] Change language to Dutch
- [ ] Refresh the page (F5)
- [ ] Language remains Dutch after refresh
- [ ] Log out and log back in
- [ ] Language is still Dutch after re-login
- [ ] Open the app in a different browser/incognito
- [ ] After login, language matches saved preference

## UI Translation Tests

### Settings Page (Dutch)
- [ ] "Mijn gegevens" header displays correctly
- [ ] "Wachtwoord wijzigen" button text is Dutch
- [ ] "Bewerken" / "Annuleren" / "Opslaan" buttons work
- [ ] "Taal" section header and description are Dutch
- [ ] "Inkomende e-mail" section (if visible) is Dutch

### Admin Settings Page (Dutch)
- [ ] "Beheerdersinstellingen" title displays
- [ ] Tab labels are Dutch: Gebruikers, Taxonomie, Auditlogs, Ontgrendelingen, Systeem
- [ ] Access denied message is Dutch (for non-admin users)

### Sign-up Page (Dutch)
- [ ] "Welkom bij Atomic CRM" welcome text
- [ ] Form labels: Voornaam, Achternaam, E-mailadres, Wachtwoord
- [ ] "Account aanmaken" button text
- [ ] "Aanmaken..." loading text

### Header Language Switcher
- [ ] Language button (showing "EN" or "NL") is visible in header
- [ ] Clicking shows dropdown with both language options
- [ ] Selecting a language changes the UI immediately

### React Admin Core Translations (Dutch)
- [ ] Pagination text is Dutch (e.g., "1-10 van 50")
- [ ] "Toevoegen" button on list pages
- [ ] "Opslaan" and "Annuleren" on edit forms
- [ ] Filter labels are Dutch
- [ ] Validation messages are Dutch (e.g., "Verplicht")
- [ ] Notification messages are Dutch

### Date and Number Formatting
- [ ] Dates display in Dutch format where applicable
- [ ] Currency amounts use correct locale formatting
- [ ] Charts/statistics use appropriate number formatting

## Authentication Flows (Dutch)

### Login Page
- [ ] "Inloggen" button text
- [ ] Error messages appear in Dutch

### Forgot Password
- [ ] "Wachtwoord vergeten?" link text
- [ ] Password reset confirmation message is Dutch

### Set Password Page
- [ ] Form labels and instructions are Dutch

## Edge Cases

### Missing Translations
- [ ] No untranslated text appears as translation keys (e.g., "crm.settings.myInfo")
- [ ] No broken interpolation (e.g., "%{name}" showing literally)

### Mixed Content
- [ ] Switching between languages doesn't cause layout issues
- [ ] Icons and buttons remain properly aligned
- [ ] Long Dutch text doesn't overflow containers

### Browser Locale
- [ ] App respects saved preference over browser locale
- [ ] New users see default language (English) initially

## Email Templates (Manual Verification)

### Testing Email Templates
1. Use Supabase Inbucket (localhost:54324) for local testing
2. Trigger each email type:
   - [ ] User invite email displays correctly
   - [ ] Password recovery email displays correctly

### Email Template Content
- [ ] Dutch templates are available in `supabase/templates/*.nl.html`
- [ ] Templates maintain correct styling
- [ ] All template variables ({{ .Email }}, etc.) work correctly

## Performance

- [ ] Language switching is instant (no visible delay)
- [ ] No console errors related to translations
- [ ] No network requests fail due to locale changes

## Documentation

- [ ] `docs/email-templates.md` exists and is accurate
- [ ] Translation files are well-organized in `src/i18n/`
- [ ] Comments in translation files explain structure

---

## Test Results

| Test Category | Pass | Fail | Notes |
|---------------|------|------|-------|
| Language Selection | | | |
| Language Persistence | | | |
| UI Translations | | | |
| Authentication Flows | | | |
| Edge Cases | | | |
| Email Templates | | | |
| Performance | | | |

**Tested By:** _________________  
**Date:** _________________  
**Environment:** _________________
