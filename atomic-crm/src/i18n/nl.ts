/**
 * Dutch translations for the CRM application
 * 
 * This file contains:
 * 1. Custom CRM-specific translations (crm namespace)
 * 2. Dutch translations for ra-supabase auth components
 */

// Dutch translations for Supabase auth (there's no official Dutch package)
export const raSupabaseDutchMessages = {
  "ra-supabase": {
    auth: {
      email: "E-mailadres",
      confirm_password: "Wachtwoord bevestigen",
      sign_in_with: "Inloggen met %{provider}",
      forgot_password: "Wachtwoord vergeten?",
      reset_password: "Wachtwoord herstellen",
      password_reset:
        "Je wachtwoord is gereset. Je ontvangt een e-mail met een link om in te loggen.",
      missing_tokens: "Toegangs- en verversingstokens ontbreken",
      back_to_login: "Terug naar inloggen",
    },
    reset_password: {
      forgot_password: "Wachtwoord vergeten?",
      forgot_password_details: "Vul je e-mailadres in voor instructies.",
    },
    set_password: {
      new_password: "Kies je wachtwoord",
    },
    validation: {
      password_mismatch: "Wachtwoorden komen niet overeen",
    },
  },
};

// Custom CRM translations in Dutch
export const crmDutchMessages = {
  crm: {
    // Settings page
    settings: {
      title: "Instellingen",
      myInfo: "Mijn gegevens",
      changePassword: "Wachtwoord wijzigen",
      edit: "Bewerken",
      cancel: "Annuleren",
      save: "Opslaan",
      profileUpdated: "Je profiel is bijgewerkt",
      passwordResetSent: "Er is een e-mail verstuurd om je wachtwoord te resetten",
      errorOccurred: "Er is een fout opgetreden. Probeer het opnieuw",
      inboundEmail: "Inkomende e-mail",
      inboundEmailDescription:
        "Je kunt e-mails naar het inkomende e-mailadres van je server sturen, bijvoorbeeld door het toe te voegen aan het Cc: veld. De CRM verwerkt de e-mails en voegt notities toe aan de bijbehorende contacten.",
      copied: "Gekopieerd!",
      copy: "Kopiëren",
      language: "Taal",
      languageDescription: "Kies je voorkeurstaal voor de applicatie",
    },
    // Common actions
    actions: {
      loading: "Laden...",
      error: "Fout",
      success: "Gelukt",
      confirm: "Bevestigen",
      cancel: "Annuleren",
      delete: "Verwijderen",
      edit: "Bewerken",
      save: "Opslaan",
      create: "Aanmaken",
      search: "Zoeken",
      filter: "Filteren",
      export: "Exporteren",
      import: "Importeren",
    },
    // Resources
    resources: {
      candidates: {
        name: "Kandidaat |||| Kandidaten",
        fields: {
          first_name: "Voornaam",
          last_name: "Achternaam",
          email: "E-mailadres",
          phone: "Telefoonnummer",
          status: "Status",
          branch: "Branche",
          profession: "Beroep",
          created_at: "Aangemaakt op",
        },
      },
      vacancies: {
        name: "Vacature |||| Vacatures",
        fields: {
          title: "Titel",
          description: "Beschrijving",
          company: "Bedrijf",
          start_date: "Startdatum",
          end_date: "Einddatum",
          status: "Status",
        },
      },
      companies: {
        name: "Bedrijf |||| Bedrijven",
        fields: {
          name: "Naam",
          sector: "Sector",
          phone: "Telefoonnummer",
          website: "Website",
          address: "Adres",
        },
      },
      contacts: {
        name: "Contact |||| Contacten",
        fields: {
          first_name: "Voornaam",
          last_name: "Achternaam",
          email: "E-mailadres",
          phone: "Telefoonnummer",
          company: "Bedrijf",
        },
      },
      deals: {
        name: "Deal |||| Deals",
        fields: {
          name: "Naam",
          amount: "Bedrag",
          stage: "Fase",
          company: "Bedrijf",
        },
      },
      sales: {
        name: "Medewerker |||| Medewerkers",
        fields: {
          first_name: "Voornaam",
          last_name: "Achternaam",
          email: "E-mailadres",
        },
      },
    },
    // Dashboard
    dashboard: {
      title: "Dashboard",
      welcome: "Welkom",
      recentActivity: "Recente activiteit",
      statistics: "Statistieken",
    },
    // Login/Auth pages
    auth: {
      signUp: "Registreren",
      signIn: "Inloggen",
      signOut: "Uitloggen",
      forgotPassword: "Wachtwoord vergeten",
      resetPassword: "Wachtwoord herstellen",
      setPassword: "Wachtwoord instellen",
      email: "E-mailadres",
      password: "Wachtwoord",
      confirmPassword: "Wachtwoord bevestigen",
      rememberMe: "Onthoud mij",
      noAccount: "Nog geen account?",
      hasAccount: "Al een account?",
      createAccount: "Account aanmaken",
      welcomeTitle: "Welkom bij Atomic CRM",
      createFirstUser: "Maak het eerste gebruikersaccount aan om de installatie te voltooien.",
      userCreated: "Eerste gebruiker succesvol aangemaakt",
      creating: "Aanmaken...",
    },
    // Admin settings
    admin: {
      settings: "Beheerdersinstellingen",
      userManagement: "Gebruikersbeheer",
      systemSettings: "Systeeminstellingen",
      auditLogs: "Auditlogs",
      taxonomy: "Taxonomie",
      unlockRequests: "Ontgrendelverzoeken",
      accessDenied: "Toegang geweigerd",
      accessDeniedDescription:
        "Je hebt geen toestemming om de beheerdersinstellingen te bekijken. Deze sectie is alleen beschikbaar voor beheerders.",
      description:
        "Beheer gebruikers, taxonomie, auditlogs, ontgrendelverzoeken en systeemconfiguratie.",
      tabs: {
        users: "Gebruikers",
        taxonomy: "Taxonomie",
        auditLogs: "Auditlogs",
        unlocks: "Ontgrendelingen",
        system: "Systeem",
      },
    },
    // Matching page
    matching: {
      title: "Matching",
      description: "Match kandidaten met vacatures",
    },
    // Taxonomy page
    taxonomy: {
      title: "Taxonomie",
      branches: "Branches",
      professions: "Beroepen",
    },
    // Date/time formatting
    dates: {
      today: "Vandaag",
      yesterday: "Gisteren",
      tomorrow: "Morgen",
      thisWeek: "Deze week",
      lastWeek: "Vorige week",
      thisMonth: "Deze maand",
      lastMonth: "Vorige maand",
    },
    // Empty states
    empty: {
      noResults: "Geen resultaten gevonden",
      noData: "Geen gegevens beschikbaar",
    },
  },
};
