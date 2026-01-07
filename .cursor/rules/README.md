# Cursor Rules

This directory contains Cursor rules that help guide code generation and editing.

## Rule Files

- **project-structure.mdc**: Overview of the project structure and key directories
- **styling-guide.mdc**: CSS and styling guidelines using Tailwind and globals.css
- **component-guidelines.mdc**: Best practices for creating and organizing React components
- **api-routes.mdc**: Guidelines for creating API routes and backend functionality
- **technical-language.mdc**: Communication guidelines for non-technical users

## How Rules Work

- **alwaysApply**: Rules that are always active (no need to specify when they run)
- **globs**: Rules that only apply to specific file types (e.g., `*.tsx`, `*.css`)
- **description**: Rules that can be searched and applied manually

## Editing Rules

Rules use Markdown format with frontmatter metadata. To reference files, use:
```
[filename.ext](mdc:path/to/file.ext)
```

## Best Practices

1. Always specify file names and directories
2. Check for existing CSS in globals.css before adding new styles
3. Keep explanations simple for non-technical users
4. Use existing components and utilities when possible

