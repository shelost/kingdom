---
title: Hanul is the sky
korean: 하늘은 하늘이다
eyebrow: A realm and a whole idea, in the plainest Korean word there is, and why English says "sky"
order: 19
---

**CANON** (Heewon, 2026-12-12): **Hanul (하늘) is a big theme**, both the name of a literal realm and a general concept that runs under the whole story. In English, **translate it "sky", not "heaven"**: "heaven" sounds Chinese, and 하늘 does not. And **하늘 아래 두 임금** ("two kings under the sky") is a good phrase for the story, and good because it is **100% native Korean** (하늘, 아래, 두, 임금), with no Sinic word in it.

## The rule for the English text

- **하늘 → sky** (the Sky, the sky-gods, the Sky realm, the court of the Sky). The four-realms table's "Heaven" for realm 0 is to be read "Sky" from now on.
- **天 → heaven** where the word is Chinese: the Tang emperor's Son of Heaven (天子), the Mandate of Heaven (天命), the Heavenly Qaghan (天可汗), "all under heaven" (天下) as the Tang court says it. The English follows the language of the speaker, and the whole point is that a Tang mouth says *heaven* and a Korean mouth says *sky*. See [Native words and borrowed ones](native-words-and-borrowed-ones.md).
- **Honest caveat:** *heaven* is itself an old Germanic English word (Old English *heofon*), so the case against it is not its roots. It is what it carries: the Christian heaven, and the Chinese 天 as the English renderings have taught us to read it. *Sky* is the plain, physical word, the one a child points at. That is Heewon's ear, and the ear decides.
- **The Heaven–Earth King** (천지왕, 天地王) keeps his Sinic Jeju name; it is the *Cheonjiwang Bonpuri*'s own title. In English it can stay "Heaven–Earth King", since the myth's own name is in Chinese characters. A softer rendering ("Sky–Earth King") is for Heewon to say. **Open.**

## What the sky is in the story

- **A realm**: Hanul, realm 0 in [The four realms](four-realms.md): the Heaven–Earth King, Hwanung and the Three Furies, a round of cloud above the Western Flower Field, "a court, not a peer country". Its gods wear white over the god's own colour ([gods-by-realm](../dress/gods-by-realm.md), where the realm is still headed "Heaven").
- **An idea**: the sky is what a king answers to. The Tang court says its emperor holds *the Mandate of Heaven*; the Korean song says *하늘이 아들을 보내시니*, the sky sent its son. Two ways to say who a ruler belongs to. That difference can run the length of the story.
- **A promise**: the Wanggeom song begins and ends on the sky sending a son ([The Wanggeom song](../story/wanggeom-song.md)). *하늘 피 받은 임금들* ("kings who took the sky's blood") is in it already, in the same plain words.
- **A word the Christian ending can use**: in the Korean Lord's Prayer, "heaven" is 하늘 (하늘에 계신 우리 아버지여). The standard account of 하느님 / 하나님, the Korean name for God, is that it was formed from 하늘 and *-님*, "sky-lord". **Not re-checked this session; the derivation is debated** (some read 하나님 as "the One"). If it holds, Hannim comes out of the same word the pagan gods live under, which is the Renaissance model in a single syllable ([Hannim is rare](hannim-is-rare.md)). **PROPOSED**: let the story hear that, once and late, without a sermon.

## 하늘 아래 두 임금

- It is the story's own phrase for the idea that one land has one king under one sky. Its Chinese cousin is **天無二日，民無二王**, "the sky has not two suns, the people not two kings" (a saying from the classics, **RECORD**, general knowledge, not checked this session). The Korean phrase says it with none of the Chinese words.
- **What kind of thing it is:** a house phrase we choose, not a quoted proverb. I do not know that "하늘 아래 두 임금" is an attested Korean saying, so **do not put it in a record's mouth as if it were one**. A character may say it; the wiki should not call it a proverb.
- **Where it bites**: the two-suns-and-two-moons age of the *Cheonjiwang Bonpuri* (the realms before the twin gods shot the extra suns down) is the mythic shape of "two kings under the sky", and the three-way wars of the Samhan are the human one. It pairs with [불사이군](../story/bulsa-igun.md) (one cannot have two masters) and with the Tang court's own **ban on two Heavenly Qaghans**: a world with two kings under the sky ends in a war, and the winner closes it.
- **Use**: a short line to say in the field, not a lecture. Keep it in native words in both languages: the Korean line as above; the English "two kings under one sky" (not "heaven").

## Where the sweep has reached (2026-12-12)

- **Done, display names of the realm**: the department name (`godRanks.ts`), the place card (`places.ts`, with "Heaven" kept as an alias so search still finds it), the people realm labels, the film chapter labels, the wiki chart and pantheon labels, the stage site and hall banners and the god rows. All now say **Sky**.
- **Done, the story**: every English line in `story.json` whose Korean says 하늘 and whose English said heaven, now "the sky" (about a hundred sentences, by the rule: *the Korean decides*). Where a Korean line says 하늘 and the English used it as a person ("Heaven help us"), the English is **"Sky above, help us"**.
- **Left on purpose, as heaven**: the Tang and Japanese court speech (Son of Heaven, Mandate of Heaven, Heavenly Qaghan, Heavenly Sovereign, 天下 "all under heaven"); the *Emperor*, *Tang* and *Xue Rengui* episodes; the *Wa* episode, where two courts call their ruler heaven; the Chinese poem to Eulji Mundeok; every `quote` block (record translations such as the Nihon Shoki and the Samguk Yusa, whose originals say 天); Buddhist names (the Thirty-Three Heavens, the Western Heavens, the Four Heavenly Kings); and the Sinic place and object names (Heaven Lake 天池, the heavenly horse 天馬, the Heavenly Deer).
- **Still to do, by hand**: *data* prose that says "heaven" for the realm in running text (about three hundred hits across `people.ts`, `culture.ts`, `relations.ts`, `cosmos.ts` and the wiki), and `quote`-type lines whose Korean is plain 하늘. Each needs a look at its Korean, so none was changed blind.

## The Elemental Warriors and the Elemental Ministers

**CANON** (Heewon, 2026-12-17): the three who stand with the Heaven–Earth King (Byurak the lightning, Uré the thunder, Hwaduk the fire) are **the Elemental Warriors**. The three who came down with Hwanung (Pungbek the wind, Usa the rain, Unsa the clouds) are **the Elemental Ministers**. Each brings their own element down to earth. Their old names, the Three Divine Warriors and the Three Divine Ministers, are kept only as search aliases (`divinewarriors`, `divineministers` in people.ts). Mujangsung, the gatekeeper of the Western Heavens, is not one of them.
