---
title: Where names come from
korean: 이름의 유래
eyebrow: One sourced line for every name, and a seal for how sure it is
order: 17
---

**CANON** (Heewon, 2027-01-02): every name on the wiki has an etymology. The lines live in the entry's own page (`## Where the name comes from`) where that page is a Markdown file, and in `src/lib/data/name-origins.json`, by entry id, where it is not yet:

| Field | What |
|---|---|
| `en`, `ko` | One short line each. Plain words; the characters are quoted only when they explain something. |
| `truth` | How sure the **origin** is. It can differ from the name: 毗曇 is in the record, and its tie to the Abhidharma is a scholar's reading. |
| `source`, `sourceKo` | The book or the scholar, short. Required for record, legend, reading and late. |
| `hidden` | Kept in the file, out of the profile. |

## The seals

| `truth` | Use it when |
|---|---|
| `record` 記 | The old source itself explains the name ("the shore of Ajin", "good archers were called Jumong"). |
| `legend` 傳 | It explains it inside a miracle. |
| `reading` 解 | A modern scholar proposes it. Name the scholar or the reference work. |
| `late` 後 | A late genealogy, play or folk telling. |
| `characters` 字 | Nobody explains it, but the characters have plain meanings. The line says what they mean, and never that this is why it was given. |
| `unknown` 未 | Not recorded, or a native name whose characters only spell its sound. |
| `invention` 創 | Ours. |

## Rules

- **Never make one up.** An entry whose name is ours and was never explained is left out until Heewon says what it means.
- **Borrowed characters are not meanings.** 居柒 spells a native word for "rough"; it does not mean "dwell" and "seven". For a native name written by sound, say so, and give the native word only if a source does.
- A title used as a name (Cow Ka, King of Silla's Dragon) is explained as a title.
- A role with no name (Gate Guard, Persian Envoy) gets no line.

## Bidam, the model

In the story he tells his father what his name means: "I was named after the Abhidharma, the higher teaching" (*The Higher Teaching*, 610). Outside it, 毗曇 is the usual short form of 阿毗曇, Abhidharma, and Lee Ki-dong (『신라사학보』 13, 2008, as Namuwiki quotes him) reads the name that way; he also wonders whether Bidam is the general the record spells 弼呑. The record itself never explains it, so the seal is 解.
