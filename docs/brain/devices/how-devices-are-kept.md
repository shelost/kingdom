---
title: How devices are kept
korean: 장치를 적는 법
eyebrow: Every plant, every payoff, and what is still owed
order: 1
---

**CANON** (Heewon asked for this section on 2026-12-12, because the dashboard's list of callbacks was not clear enough to tell what was meant).

A **device** is a line, an object or a scene written on purpose to be spent later, or to spend something earlier. The reader may never notice one. The writer has to, because a payoff with no plant is luck and a plant with no payoff is a loose end. The rules for how to plant and spend are in `.cursor/rules/story-script-style.mdc` under *Suspense: plant, withhold, pay off*. This folder is where the actual ones are written down.

## One note per scene or per thread

Each note answers, for every device in it:

| | |
|---|---|
| **What it is** | The line, object or beat, quoted as it stands in `src/lib/data/story.json`. |
| **Where** | The episode, the scene, and the words to search for (block numbers move; words do not). |
| **What it foretells** | The later thing it is for, and in which episode. |
| **Status** | **Planted** (only the plant is written), **Spent** (the payoff is written too), or **Owed** (the plant is in the book and the payoff is not written yet: the next agent writes it). |
| **What is real** | Each fact marked **RECORD** (with its source), **LEGEND**, or **INVENTION**, so a reader who learns history here is not misled. |

Say **Owed** plainly. An owed device is the most useful thing in the folder: it is a promise the book has made to the reader.

## What it is not

- It is not a summary of the episode. The page tells the story; the note tells the writer why a line is there.
- It does not replace `src/lib/callbacks.ts`, which feeds the dashboard's picture-and-quote list of threads. That list is for readers of the dashboard. These notes are for the person writing the next scene, and carry the reasons and the owed list.
- Same-night retellings and questions answered in the same scene are not devices.

## The notes so far

- [Three envoys in Chang'an](three-envoys-in-changan.md): the Tibetan, the Roman and the Persian at the lesser table, and what each one tells Chunchu that comes true.
