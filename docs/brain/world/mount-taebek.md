---
title: Mount Taebek, never Paektu
korean: 태백산
eyebrow: The one name for the snow mountain with Heaven Lake
order: 4
---

**CANON.** Hwanung comes down on **Mount Taebek** (태백산, the Samguk Yusa's 太伯山): the snow mountain with Heaven Lake in its crater, at the roof of the north. That is its **only name** in this story.

Never write Paektu, Pektu, Baekdu, Changbai, 백두 or 장백 for the mountain: not in prose, labels, alt text or image prompts. File and id names that already exist (`paektu`, `pl_baekdu.png`) stay as they are.

**One exception:** the range that runs from it to Mt. Jiri keeps its real name, **Baekdu-daegan** (백두대간), the Great Spine.

## Why

**RECORD:** the Samguk Yusa places Hwanung's descent on Taebek. The later names belong to later ages and to modern borders, and each carries a politics the story does not want on its first page.

## Enforcement

`src/lib/canonNames.test.ts` fails on the old names, so a slip shows up in `pnpm test` (see [Checks and the build](../working/checks-and-build.md)).
