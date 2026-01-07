# Git Workflow

## Branching Strategy

### Main Branches
- **`main`** - Production releases only
  - Protected branch
  - Only updated via merge from `develop` or `release/*`
  - Each commit should be tagged with version number

- **`develop`** - Integration branch
  - Main development branch
  - All feature branches merge here
  - Deployed to staging environment

### Supporting Branches
- **`feature/*`** - New features
  - Naming: `feature/candidate-matching`, `feature/vacancy-management`
  - Created from `develop`
  - Merged back to `develop` when complete

- **`fix/*`** - Bug fixes
  - Naming: `fix/login-error`, `fix/rls-policy`
  - Can be created from `develop` or `main` (for hotfixes)
  - Merged back to originating branch

- **`release/*`** - Release candidates
  - Naming: `release/v1.0.0`
  - Created from `develop` when feature complete
  - Only bug fixes allowed
  - Merged to `main` and `develop` when ready

## Workflow

### Starting a New Feature
```bash
# Ensure you're on develop and up to date
git checkout develop
git pull origin develop

# Create feature branch
git checkout -b feature/your-feature-name

# Work on your feature...
# Commit changes
git add .
git commit -m "feat: add candidate matching logic"
```

### Committing Changes
Follow conventional commits:
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting)
- `refactor:` - Code refactoring
- `test:` - Adding tests
- `chore:` - Maintenance tasks

### Pushing Changes
```bash
# Push feature branch
git push -u origin feature/your-feature-name

# Create pull request on GitHub
# Merge to develop after review
```

### Updating from Upstream (Atomic CRM)
```bash
# Fetch updates from original Atomic CRM
git fetch upstream

# Merge updates into develop
git checkout develop
git merge upstream/main

# Resolve conflicts if any
# Push updated develop
git push origin develop
```

## Remote Configuration

- **`origin`** - Your forked repository
- **`upstream`** - Original Atomic CRM repository (marmelab/atomic-crm)

## Best Practices

1. **Always pull before starting work**
   ```bash
   git checkout develop
   git pull origin develop
   ```

2. **Keep feature branches small and focused**
   - One feature per branch
   - Regular commits (at least daily)

3. **Write clear commit messages**
   - Use present tense: "Add feature" not "Added feature"
   - First line max 50 characters
   - Detailed explanation in body if needed

4. **Never commit directly to `main` or `develop`**
   - Always use feature branches
   - Use pull requests for code review

5. **Keep branches up to date**
   - Regularly merge `develop` into your feature branch
   - Rebase if preferred (but coordinate with team)

## Troubleshooting

### Undo last commit (keep changes)
```bash
git reset --soft HEAD~1
```

### Undo last commit (discard changes)
```bash
git reset --hard HEAD~1
```

### Update feature branch with latest develop
```bash
git checkout feature/your-feature
git merge develop
# Resolve conflicts if any
```
