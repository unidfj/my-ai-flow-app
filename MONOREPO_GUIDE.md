# Monorepo Guide

## 1) Open the correct folder in IDE

Open repository root:

`my-ai-flow-app/`

Do not open `apps/desktop` alone if you want workspace-level scripts and docs.

## 2) Where code lives

- Desktop product code: `apps/desktop/src`
- Shared assets/utilities: `packages/shared/src`
- Documentation site: `websites/docs/docs`
- Tooling scripts: `tools/scripts`

## 3) Daily commands

- Start desktop app: `pnpm dev`
- Start docs site: `pnpm dev:docs`
- Lint all packages: `pnpm lint`
- Spell check: `pnpm spellcheck`

## 4) Scoped package commands

- `pnpm --filter @my-ai-flow/desktop start`
- `pnpm --filter @my-ai-flow/docs dev`
- `pnpm --filter @my-ai-flow/shared build`

## 5) Resume from old tabs

If old IDE tabs point to `src/*`, reopen files from:

- `apps/desktop/src/main.ts`
- `apps/desktop/src/preload.ts`
- `apps/desktop/src/env.d.ts`

## 6) Resume-friendly branch and commit style

- Branch: `feat/<scope>-<summary>`
- Commit: Conventional Commits (`feat:`, `fix:`, `docs:`)
