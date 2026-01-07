# Development Checklist

## Before Starting Work
- [ ] Pull latest from develop branch
- [ ] Create feature branch from develop
- [ ] Review related documentation
- [ ] Check for open issues or related PRs

## During Development
- [ ] Write tests for new features
- [ ] Update TypeScript types if needed
- [ ] Follow code style guidelines (ESLint, Prettier)
- [ ] Document complex logic with comments
- [ ] Test locally before committing

## Before Committing
- [ ] Run `npm run lint` (fix all errors)
- [ ] Run `npm run type-check` (fix all errors)
- [ ] Run `npm run test` (all tests pass)
- [ ] Run `npm run format` (code formatted)
- [ ] Review your changes (`git diff`)
- [ ] Write clear commit message

## Before Creating Pull Request
- [ ] All tests passing
- [ ] No TypeScript errors
- [ ] No ESLint errors
- [ ] Code formatted with Prettier
- [ ] Documentation updated (if needed)
- [ ] Changelog updated (if user-facing change)
- [ ] Self-review of code changes

## Before Merging to Develop
- [ ] Code review completed
- [ ] All CI checks passing
- [ ] Staging deployment tested (if applicable)
- [ ] Documentation updated
- [ ] No merge conflicts

## Weekly Maintenance
- [ ] Update dependencies (if needed)
- [ ] Review and close stale branches
- [ ] Update documentation
- [ ] Review error logs
- [ ] Check for security updates
