---
title: Checks and the build
korean: 검사와 빌드
eyebrow: Running CI's checks locally, and why the build stops
order: 1
---

CI (`.github/workflows/ci.yml`, Node 24: the Capacitor iOS packages need 24 or newer) runs `pnpm check`, `pnpm test` and `pnpm build`. Do the same before every commit: each commit must stay buildable, since everyone builds on `main`. Use **pnpm only**.

## What goes wrong locally (found 2026-12-02)

- **Install first.** A worktree's `node_modules` can be older than the lockfile. Vitest goes missing, which shows as three type errors in `vite.config.ts` and `volumeLeaves.test.ts` and `vitest: command not found`. `pnpm install --frozen-lockfile` fixes both; after it `pnpm check` should report 0 errors.
- **The build stops at the Vercel adapter.** Only Node 26 is installed on this machine, and `@sveltejs/adapter-vercel` refuses it ("use Node 20, 22, or 24"). The client and server bundles compile and then the adapter step fails. That failure is the machine, not the code.
- **Use `npx vite build`, not `pnpm build`.** The `prebuild` script (`scripts/sync-temp-deploy.mjs`) rewrites the tracked `.vercelignore` and `src/lib/tempArtInventory.ts`.
- **Merging `main` into a worktree can kill its running dev server**, because the watcher reads a route file the merge just deleted. Restart it.
- **One test is flaky:** the yut game test "plays whole games against itself" (`src/lib/games/yut/rules.test.ts`) can time out at 5 seconds in a full run and passes alone.

## After a build

The failed build still leaves `.svelte-kit/output/server` behind, so `vite preview` works. Per-route weight is measured as described in [Measuring performance](measuring-performance.md).

See also [Landing work on main](landing-on-main.md).
