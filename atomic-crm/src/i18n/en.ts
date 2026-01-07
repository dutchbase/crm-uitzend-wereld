/**
 * English translations for the CRM application
 * 
 * This file contains custom CRM-specific translations (crm namespace)
 * The ra-language-english and ra-supabase-language-english packages
 * provide the base React Admin and Supabase translations.
 */

// Custom CRM translations in English
export const crmEnglishMessages = {
  crm: {
    // Settings page
    settings: {
      title: "Settings",
      myInfo: "My info",
      changePassword: "Change password",
      edit: "Edit",
      cancel: "Cancel",
      save: "Save",
      profileUpdated: "Your profile has been updated",
      passwordResetSent: "A reset password email has been sent to your email address",
      errorOccurred: "An error occurred. Please try again",
      inboundEmail: "Inbound email",
      inboundEmailDescription:
        "You can start sending emails to your server's inbound email address, e.g. by adding it to the Cc: field. Atomic CRM will process the emails and add notes to the corresponding contacts.",
      copied: "Copied!",
      copy: "Copy",
      language: "Language",
      languageDescription: "Choose your preferred language for the application",
    },
    // Common actions
    actions: {
      loading: "Loading...",
      error: "Error",
      success: "Success",
      confirm: "Confirm",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      save: "Save",
      create: "Create",
      search: "Search",
      filter: "Filter",
      export: "Export",
      import: "Import",
    },
    // Resources
    resources: {
      candidates: {
        name: "Candidate |||| Candidates",
        fields: {
          first_name: "First name",
          last_name: "Last name",
          email: "Email",
          phone: "Phone",
          status: "Status",
          branch: "Branch",
          profession: "Profession",
          created_at: "Created at",
        },
      },
      vacancies: {
        name: "Vacancy |||| Vacancies",
        fields: {
          title: "Title",
          description: "Description",
          company: "Company",
          start_date: "Start date",
          end_date: "End date",
          status: "Status",
        },
      },
      companies: {
        name: "Company |||| Companies",
        fields: {
          name: "Name",
          sector: "Sector",
          phone: "Phone",
          website: "Website",
          address: "Address",
        },
      },
      contacts: {
        name: "Contact |||| Contacts",
        fields: {
          first_name: "First name",
          last_name: "Last name",
          email: "Email",
          phone: "Phone",
          company: "Company",
        },
      },
      deals: {
        name: "Deal |||| Deals",
        fields: {
          name: "Name",
          amount: "Amount",
          stage: "Stage",
          company: "Company",
        },
      },
      sales: {
        name: "Team member |||| Team members",
        fields: {
          first_name: "First name",
          last_name: "Last name",
          email: "Email",
        },
      },
    },
    // Dashboard
    dashboard: {
      title: "Dashboard",
      welcome: "Welcome",
      recentActivity: "Recent activity",
      statistics: "Statistics",
    },
    // Login/Auth pages
    auth: {
      signUp: "Sign up",
      signIn: "Sign in",
      signOut: "Sign out",
      forgotPassword: "Forgot password",
      resetPassword: "Reset password",
      setPassword: "Set password",
      email: "Email",
      password: "Password",
      confirmPassword: "Confirm password",
      rememberMe: "Remember me",
      noAccount: "Don't have an account?",
      hasAccount: "Already have an account?",
      createAccount: "Create account",
      welcomeTitle: "Welcome to Atomic CRM",
      createFirstUser: "Create the first user account to complete the setup.",
      userCreated: "Initial user successfully created",
      creating: "Creating...",
    },
    // Admin settings
    admin: {
      settings: "Admin Settings",
      userManagement: "User management",
      systemSettings: "System settings",
      auditLogs: "Audit logs",
      taxonomy: "Taxonomy",
      unlockRequests: "Unlock requests",
      accessDenied: "Access Denied",
      accessDeniedDescription:
        "You don't have permission to access admin settings. This section is only available to administrators.",
      description:
        "Manage users, taxonomy, audit logs, unlock requests, and system configuration.",
      tabs: {
        users: "Users",
        taxonomy: "Taxonomy",
        auditLogs: "Audit Logs",
        unlocks: "Unlocks",
        system: "System",
      },
    },
    // Matching page
    matching: {
      title: "Matching",
      description: "Match candidates with vacancies",
    },
    // Taxonomy page
    taxonomy: {
      title: "Taxonomy",
      branches: "Branches",
      professions: "Professions",
    },
    // Date/time formatting
    dates: {
      today: "Today",
      yesterday: "Yesterday",
      tomorrow: "Tomorrow",
      thisWeek: "This week",
      lastWeek: "Last week",
      thisMonth: "This month",
      lastMonth: "Last month",
    },
    // Empty states
    empty: {
      noResults: "No results found",
      noData: "No data available",
    },
  },
};
