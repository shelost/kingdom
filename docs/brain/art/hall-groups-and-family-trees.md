---
title: Halls by group and by family tree
korean: 무리별·가계도
eyebrow: The wiki decides who stands with whom; the floor draws the tree
order: 4
---

**CANON** (Heewon, 2026-12-06). The hall of people can be sorted by the wiki's **groups**, with a dropdown to choose a few to see, and by **clan**, with the family tree drawn on the floor between the real stands and the stands set out as the tree.

## The wiki is the only source

Nothing about kin or membership is decided in the hall. Groups come from each person's `groups`, kin from each person's `family` rows in `src/lib/people.ts` (`src/lib/stage/build/hallKin.ts` reads them). To add someone to a tree, add the row to the wiki; the floor follows.

A hall figure whose id is not its wiki id (대별왕 is `daebyul` in the hall and `daebyeol` in the wiki) is bridged in `WIKI` at the top of `hallKin.ts`. A new figure with a different id needs a line there, or it stands outside every tree.

## Groups

- A person in several groups can stand in one place only. With no group chosen, the largest group takes them. That is **why there is a dropdown**: a chosen group stands whole, and of several chosen the first chosen wins.
- Only groups with two or more figures in the hall are offered.

## The tree on the floor

- **Brass line**: descent. Down from the couple (or the one parent) to a bar, and from the bar to each child.
- **Double red line**: a marriage.
- **Broken brass line**: a tie that is not birth: a foster child, a niece or nephew whose own parent does not stand in the hall, step-brothers.
- One who married twice stands **between** the two. A child of only one of them hangs from that parent's own stand (Biryu from Sosuno, not from Jumong).
- A brother or sister of one who married in stands beside them (Haewonmek beside Haemosu).
- Cousins are not drawn: the line would need a parent who is not there.

## A limit to know

A floor holds at most as many sections as the hall's other sorts have rows (`rowCount` in `hall.ts`, 16 for the hall of people). The wiki gives the hall exactly 16 families today, so a seventeenth would be left out without a word until that limit is lifted. Of the 25 groups, the 16 largest with members still free stand when none is chosen; any of the 25 can be chosen from the dropdown.

## What is record and what is not

The lines repeat the wiki, so they carry the wiki's own mix. **RECORD**: Yeon Gesomun and Namseng (Samguk Sagi), Taizong, Gaozong and Wu Zetian (the Tang histories), Saimei, Tenji and Kōtoku (Nihon Shoki), the Silla Kim line (Samguk Sagi). Legend written down: Hwanung, Ungnyeo and Dangun; Suro and Heo Hwangok (Samguk Yusa); Hyukgosé and Alyoung; Jumong's house. **INVENTION**: the gods' households where the chronicle made them (Beongae and Byeorak as a married pair). The floor does not mark the difference; each figure's own card does.

Banners keep to [one short word](hall-row-labels.md).
