# Monorepo

Current architecture keeps app runtime and docs as separate consumers:

- Runtime app: `apps/desktop`
- Documentation consumer: `websites/docs`
- Reusable assets: `packages/shared`
- Shared TS baseline: `packages/tsconfig`

For old path mapping and IDE transition tips, see `/MONOREPO_GUIDE.md` in repo root.
