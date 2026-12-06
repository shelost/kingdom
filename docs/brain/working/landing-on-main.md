---
title: Landing work on main
korean: main에 합치기
eyebrow: One branch, one server, a local fast-forward
order: 2
---

**CANON** (Heewon, 2026-12-03, and again, stronger, 2026-12-05: "all work should just be on main from now on"). `AGENTS.md` has the rule under "Working in the repo"; this note holds the reasons and the habits around it.

## The rule

- All work from every session lands on **`main`**. No long-lived side branches, unless Heewon says otherwise for a task.
- **One dev server**, run from the main checkout on `http://localhost:5173`. A session stuck in a worktree lands each change on main at once and previews through that server, not its own.
- Session branches (`claude/*` worktrees) land by a **local fast-forward** in the main checkout, not by a GitHub PR: `git -C <main checkout> merge --ff-only <branch>`. Nothing is pushed unless Heewon asks.

## Habits

- **Merge `main` into the branch first**, in the worktree, and run the checks there (see [Checks and the build](checks-and-build.md)). A merge can be clean and still break: on 2026-12-02 main's new code called a function the branch had given a third argument.
- **If the fast-forward would touch files that are dirty in the main checkout, do not do it unasked.** Name the files and ask. A yes covers that one merge, not later ones. Never force, never stash, never commit another session's work without Heewon's OK.
- **Name the URL where a change is live**, and check it is true (see [Previewing and checking the 3D work](previewing-and-checking.md)).

## Why

Many sessions work at once, often with several AI tools on the same checkout, and the main checkout usually holds another session's uncommitted edits, often in the same stage files.
