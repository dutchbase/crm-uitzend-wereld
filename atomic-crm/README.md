# Atomic CRM - Internet Nederland Customization

A customized CRM platform for Internet Nederland, built on top of [Atomic CRM](https://github.com/marmelab/atomic-crm) - a full-featured CRM built with React, shadcn-admin-kit, and Supabase.

## Project Status

**Phase 1: Foundation & Setup** ✅ **COMPLETE**

- Local development environment configured and tested
- Staging deployment on Vercel operational
- Three Supabase environments configured (dev, staging, production)
- Complete documentation structure in place
- All validation tests passing

**Next Phase:** Database Schema Extensions

## About This Customization

This is a customized version of Atomic CRM specifically designed for Internet Nederland's recruitment and candidate management needs. The platform extends Atomic CRM with:

- Candidate/lead management system
- Vacancy matching capabilities
- Agency collaboration features
- Data redaction and controlled sharing
- Branch and profession taxonomies

For the original Atomic CRM documentation and features, see the [upstream repository](https://github.com/marmelab/atomic-crm).

## Features

- 📇 **Organize Contacts**: Keep all your contacts in one easily accessible place.
- ⏰ **Create Tasks & Set Reminders**: Never miss a follow-up or deadline.
- 📝 **Take Notes**: Capture important details and insights effortlessly.
- ✉️ **Capture Emails**: CC Atomic CRM to automatically save communications as notes.
- 📊 **Manage Deals**: Visualize and track your sales pipeline in a Kanban board.
- 🔄 **Import & Export Data**: Easily transfer contacts in and out of the system.
- 🔐 **Control Access**: Log in with Google, Azure, Keycloak, and Auth0.
- 📜 **Track Activity History**: View all interactions in aggregated activity logs.
- 🔗 **Integrate via API**: Connect seamlessly with other systems using our API.
- 🛠️ **Customize Everything**: Add custom fields, change the theme, and replace any component to fit your needs.

## Quick Start

### Prerequisites

Ensure you have the following installed:

- **Node.js** 22 LTS ([Download](https://nodejs.org))
- **Docker Desktop** ([Download](https://docker.com)) - Required for local Supabase
- **Make** (Windows: via Chocolatey or WSL)

### Installation

1. **Clone the repository:**
   ```sh
   git clone https://github.com/Internet-Nederland/crm.git
   cd atomic-crm
   ```

2. **Install dependencies:**
   ```sh
   make install
   # Or manually: npm install
   ```

3. **Start local development:**
   ```sh
   make start
   ```

   This starts:
   - Frontend dev server: [http://localhost:5173/](http://localhost:5173/)
   - Local Supabase: [http://localhost:54323/](http://localhost:54323/)
   - Inbucket (email testing): [http://localhost:54324/](http://localhost:54324/)

4. **Create your first user** when prompted at http://localhost:5173/

### Development Services

When running locally, you can access:

- **Frontend:** [http://localhost:5173/](http://localhost:5173/)
- **Supabase Dashboard:** [http://localhost:54323/](http://localhost:54323/)
- **REST API:** [http://127.0.0.1:54321](http://127.0.0.1:54321)
- **Storage:** [http://localhost:54323/project/default/storage/buckets/attachments](http://localhost:54323/project/default/storage/buckets/attachments)
- **Email Testing:** [http://localhost:54324/](http://localhost:54324/)

For detailed setup instructions, see [Development Setup Guide](../docs/development-setup.md).

## Documentation

### Customization Documentation

All customization-specific documentation is located in the [`docs/`](../docs/) directory:

- **[Development Setup](../docs/development-setup.md)** - Local development environment setup
- **[Supabase Setup](../docs/supabase-setup.md)** - Supabase project configuration
- **[Deployment Guide](../docs/deployment.md)** - Staging and production deployment
- **[Git Workflow](../docs/git-workflow.md)** - Branching strategy and workflow
- **[Architecture](../docs/architecture.md)** - System architecture overview
- **[Development Checklist](../docs/development-checklist.md)** - Pre-commit and pre-merge checklist
- **[Changelog](../docs/changelog.md)** - Project changelog

### Original Atomic CRM Documentation

For original Atomic CRM features and documentation:

1. [User Management](./doc/src/content/docs/users/user-management.mdx)
2. [Importing And Exporting Data](./doc/src/content/docs/users/import-contacts.mdx)
3. [Inbound Email](./doc/src/content/docs/users/inbound-email.mdx)
4. [Configuring Supabase](./doc/src/content/docs/developers/supabase-configuration.mdx)
5. [Configuring Inbound Email](./doc/src/content/docs/developers/inbound-email-configuration.mdx) *(optional)*
6. [Deployment](./doc/src/content/docs/developers/deploy.mdx)

## Customizing Atomic CRM

To customize Atomic CRM, you will need TypeScript and React programming skills as there is no graphical user interface for customization. Here are some resources to assist you in getting started.

1. [Customizing the CRM](./doc/src/content/docs/developers/customizing.mdx)
2. [Creating Migrations](./doc/src/content/docs/developers/migrations.mdx) *(optional)*
3. [Using Fake Rest Data Provider for Development](./doc/src/content/docs/developers/data-providers.mdx) *(optional)*
4. [Architecture Decisions](./doc/src/content/docs/developers/architecture-choices.mdx) *(optional)*

## Development

### Running Tests

This project uses Vitest for unit testing. Run tests with:

```sh
make test
# Or: npm run test
```

Test files should be named `*.spec.ts` or `*.spec.tsx` and located in the `src` directory.

### Code Quality

Before committing, ensure:

```sh
npm run lint        # Check code style
npm run typecheck   # Verify TypeScript types
npm run test        # Run unit tests
npm run format      # Format code with Prettier
```

See [Development Checklist](../docs/development-checklist.md) for complete pre-commit requirements.

### Git Workflow

This project follows a Git Flow branching strategy:

- `main` - Production releases only
- `develop` - Integration branch (deployed to staging)
- `feature/*` - New features
- `fix/*` - Bug fixes

See [Git Workflow Guide](../docs/git-workflow.md) for details.

## Registry

Atomic CRM components are published as a Shadcn Registry file:
- The `registry.json` file is automatically generated by the `scripts/generate-registry.mjs` script as a pre-commit hook.
- The `http://marmelab.com/atomic-crm/r/atomic-crm.json` file is automatically published by the CI/CD pipeline

> [!WARNING]  
> If the `registry.json` misses some changes you made, you MUST update the `scripts/generate-registry.mjs` to include those changes.

## Original Atomic CRM

This project is a customization of [Atomic CRM](https://github.com/marmelab/atomic-crm) by [Marmelab](https://marmelab.com).

Atomic CRM is free and open-source. You can test the original version online at https://marmelab.com/atomic-crm-demo.

## License

This project is licensed under the MIT License, courtesy of [Marmelab](https://marmelab.com). See the [LICENSE.md](./LICENSE.md) file for details.
