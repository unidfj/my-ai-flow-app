# my-ai-flow-monorepo

## Workspace layout

- apps/desktop: Electron + React workflow app
- packages/shared: shared helpers and constants
- websites/docs: RS Press docs site
- tools: tool placeholders (python/rust scripts)

## Path migration

Old single-repo paths have moved into `apps/desktop`.

| Old path | New path |
| --- | --- |
| `src/main.ts` | `apps/desktop/src/main.ts` |
| `src/preload.ts` | `apps/desktop/src/preload.ts` |
| `src/env.d.ts` | `apps/desktop/src/env.d.ts` |
| `forge.config.ts` | `apps/desktop/forge.config.ts` |
| `vite.renderer.ts` | `apps/desktop/vite.renderer.ts` |

## Commands

- pnpm dev
- pnpm dev:docs
- pnpm lint
- pnpm spellcheck

## Package-level commands

- Desktop app: `pnpm --filter @my-ai-flow/desktop start`
- Docs site: `pnpm --filter @my-ai-flow/docs dev`
- Shared package build: `pnpm --filter @my-ai-flow/shared build`

See `MONOREPO_GUIDE.md` for detailed workflow.
