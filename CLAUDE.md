# CLAUDE.md

## Dependencies

Before recommending or adding any package, check it first:

- **Vulnerabilities:** run `npm audit` after installing, and check its dependency tree too (e.g. a package pinning an old, vulnerable version of something else).
- **Maintenance:** check when it was last published (`npm view <pkg> time.modified`) and whether it's still actively maintained. Prefer an actively maintained alternative, or a few lines of our own code, over a stale package.
- Say what you found and why you picked it when proposing the package.
