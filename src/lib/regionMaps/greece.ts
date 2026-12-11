/**
 * The Greek world in 480 BC, the year Xerxes came: the poleis that fought him, the ones that gave
 * him earth and water, the ones that waited; the gods' mountains and sanctuaries; Persia's
 * Anatolia to the east and Persian-held Egypt along the southern edge, drawn sparsely as Tang and
 * Wa are on the Samhan map.
 *
 * Sources: Herodotus, Histories, books 5–9 (the Ionian revolt to Mycale; the oracles; the muster
 * at Doriscus, 7.59–100; the bridges and the Athos canal, 7.22–36); Aeschylus, The Persians;
 * Thucydides book 1 and Plutarch's Themistocles and Aristides for the background; Pausanias for the
 * sanctuaries; the excavations at Delphi, Olympia, Dodona, Delos, Eleusis, the Acropolis, Naukratis.
 * The "marks" on each polis are the plain contrasts the Greeks drew themselves (Herodotus,
 * Thucydides 1.70 on Athenians and Spartans), simplified as a reader's handholds, not the whole truth.
 */
import type { RegionSpec } from './types';

export const GREECE: RegionSpec = {
	id: 'greece',
	title: 'Ancient Greece',
	native: 'Ἑλλάς',
	era: '480 BC · the year Xerxes came',
	blurb: 'Thirty-one Greek cities swore together at the Isthmus to stand against the Great King. Others gave him earth and water, and some waited to see who would win. Behind him stood Persia, from Sardis to Susa, with Egypt as one of its provinces.',
	lift: 11,
	sides: [
		{ id: 'league', en: 'The Hellenic League', color: '#5b8fd1', note: 'The cities that swore at the Isthmus in 481 to fight Xerxes, under Spartan command: thirty-one names on the Serpent Column at Delphi.' },
		{ id: 'medize', en: 'Medized', color: '#6d8d63', note: 'Greeks who gave Xerxes earth and water: Thessaly, most of Boeotia, Opuntian Locris, Macedon.' },
		{ id: 'neutral', en: 'Waiting', color: '#b9a77e', note: 'Argos, Corcyra, Crete and Achaea stayed out, for their own reasons.' },
		{ id: 'persia', en: 'The Persian Empire', color: '#8e4fb3', note: 'The Great King’s lands, the Ionian Greeks among them, who rowed in his fleet.' },
		{ id: 'egypt', en: 'Egypt, a Persian province', color: '#3fb6c9', note: 'Conquered by Cambyses in 525; it rose in 486 and was crushed in 484.' }
	],
	polities: [
		{
			id: 'athens', en: 'Athens', native: 'Ἀθῆναι', color: '#3f7fd6', sign: 'ΑΘΕ', signNote: 'The owl of Athena and ΑΘΕ, on the silver four-drachma coin the whole Aegean trusted.', motto: 'Owls and oars: the people rule, and the fleet is their wall.', seat: 'athens', side: 'league',
			traits: [
				{ k: 'Rule', v: 'Democracy: since Cleisthenes (508), every citizen in the Assembly; the generals elected each year.' },
				{ k: 'Strength', v: 'Two hundred triremes, built in 483 from the new Laurion silver strike at Themistocles’ urging.' },
				{ k: 'Mark', v: 'Restless, talkative, quick to dare (the Corinthians’ complaint, Thucydides 1.70). Its rowers are its poor.' },
				{ k: '480 BC', v: 'Read Delphi’s “wooden wall” as the fleet, left the city to be burned, and won at Salamis.' }
			]
		},
		{
			id: 'sparta', en: 'Sparta', native: 'Λακεδαίμων', color: '#c0392b', sign: 'Λ', signNote: 'Lambda for Lakedaimon on the bronze shields (a later vase-painters’ habit; the sign is famous, its date is argued).', motto: 'Its walls are its men.', seat: 'sparta', side: 'league',
			traits: [
				{ k: 'Rule', v: 'Two kings at once, five ephors elected yearly, and a council of elders over sixty.' },
				{ k: 'Strength', v: 'The best infantry in Greece: boys taken into the agoge at seven, red cloaks, long hair combed before battle.' },
				{ k: 'Mark', v: 'Slow to move, few words (“laconic”), iron bars for money; the helots farm and are feared.' },
				{ k: '480 BC', v: 'Commands the League by land and sea. Leonidas and his three hundred die at Thermopylae; Pausanias wins Plataea in 479.' }
			]
		},
		{
			id: 'corinth', en: 'Corinth', native: 'Κόρινθος', color: '#d4a52e', sign: 'Ϙ', signNote: 'Koppa, the old letter of Qorinthos, under the winged Pegasus on its coins.', motto: 'Two seas, two harbours, and a toll on both.', seat: 'corinth', side: 'league',
			traits: [
				{ k: 'Rule', v: 'An oligarchy of merchant families, since the tyrants of the Cypselid house fell.' },
				{ k: 'Strength', v: 'Trade: the diolkos haulway drags ships across the Isthmus; its painted pots went everywhere.' },
				{ k: 'Mark', v: 'Rich, worldly, proud: “not every man can sail to Corinth.” Aphrodite’s temple on Acrocorinth.' },
				{ k: '480 BC', v: 'Forty ships at Salamis; wanted to fall back and wall the Isthmus.' }
			]
		},
		{
			id: 'aegina', en: 'Aegina', native: 'Αἴγινα', color: '#2f9e8f', sign: '🐢', signNote: 'The sea turtle on the first coins of mainland Greece.', motto: 'The turtle island: first to strike coin, last to forgive Athens.', seat: 'aegina', side: 'league',
			traits: [
				{ k: 'Rule', v: 'Merchant oligarchy.' },
				{ k: 'Strength', v: 'Shipping and coin: its silver turtles set the standard weight across the Peloponnese.' },
				{ k: 'Mark', v: 'Athens’ bitter neighbour across the gulf, at war with her until the Persians came.' },
				{ k: '480 BC', v: 'Judged the bravest at Salamis, ahead of Athens (Herodotus 8.93).' }
			]
		},
		{
			id: 'thebes', en: 'Thebes', native: 'Θῆβαι', color: '#3c8a5a', sign: 'Ⓑ', signNote: 'The Boeotian shield, cut in at both sides, on Theban coins.', motto: 'Heracles’ city, which knelt to Xerxes.', seat: 'thebes', side: 'medize',
			traits: [
				{ k: 'Rule', v: 'A narrow clique of a few families (a “dynasteia”, the Thebans later admitted).' },
				{ k: 'Strength', v: 'Heavy farmland, good cavalry and a deep phalanx.' },
				{ k: 'Mark', v: 'Cadmus’s city, of Oedipus and Heracles. Athenians mocked Boeotians as thick “Boeotian swine”.' },
				{ k: '480 BC', v: 'Medized. Its four hundred at Thermopylae went over to the Persians; it fought for Mardonius at Plataea.' }
			]
		},
		{
			id: 'argos', en: 'Argos', native: 'Ἄργος', color: '#a08a63', sign: 'Α', signNote: 'The wolf and the alpha on Argive coins.', motto: 'Hera’s city, which would not serve under Sparta.', seat: 'argos', side: 'neutral',
			traits: [
				{ k: 'Rule', v: 'Ruled by its former serfs and newcomers after Sparta killed some six thousand of its men at Sepeia (about 494).' },
				{ k: 'Mark', v: 'Agamemnon’s land, Sparta’s oldest rival in the Peloponnese.' },
				{ k: '480 BC', v: 'Stayed out: asked for half the command, and was refused (Herodotus 7.148).' }
			]
		},
		{
			id: 'thessaly', en: 'Thessaly', native: 'Θεσσαλία', color: '#b5654a', sign: '🐎', signNote: 'The horse and the bull-wrestler on Thessalian coins.', motto: 'Horse country, whose lords invited the Mede.', seat: 'larissa', side: 'medize',
			traits: [
				{ k: 'Rule', v: 'Great horse-breeding clans, the Aleuadae of Larissa first among them, over a serf people, the penestai.' },
				{ k: 'Strength', v: 'The finest cavalry in Greece, on the widest plain.' },
				{ k: '480 BC', v: 'The Aleuadae had asked Xerxes in; when the Greeks left the Vale of Tempe, all Thessaly went over.' }
			]
		},
		{
			id: 'macedon', en: 'Macedon', native: 'Μακεδονία', color: '#e07b39', sign: '☀', signNote: 'A later sign of the royal house; Alexander I’s coins show a horseman.', motto: 'A Persian vassal who called himself a Greek.', seat: 'aigai', side: 'medize',
			traits: [
				{ k: 'Rule', v: 'A king, Alexander I, over hill barons; Greeks argued whether Macedonians were Greek at all.' },
				{ k: 'Strength', v: 'Timber for ships, and the roads Xerxes needed.' },
				{ k: '480 BC', v: 'Marched with Xerxes, yet warned the Greeks at Tempe and before Plataea (Herodotus 7.173; 9.44).' }
			]
		},
		{
			id: 'persia', en: 'Persia', native: 'Pārsa', color: '#8e4fb3', sign: 'ΒΑΣ', signNote: 'The Greeks called its ruler simply “the King”, Basileus; his gold daric shows him as an archer.', motto: 'The King of Kings, from the Aegean to the Indus.', seat: 'sardis', side: 'persia',
			edge: { lon: 29.4, lat: 38.7, glyph: 'ΠΕΡΣΑΙ' },
			traits: [
				{ k: 'Rule', v: 'Xerxes, King of Kings, through satraps over some twenty provinces, and the Royal Road from Sardis to Susa, ninety days on foot.' },
				{ k: 'Strength', v: 'Numbers: the Ten Thousand Immortals and levies of forty-six nations (Herodotus 7.61–99), with Phoenician and Egyptian fleets.' },
				{ k: 'Faith', v: 'Ahura Mazda, the Wise Lord, whose truth the King swore to uphold against the Lie.' },
				{ k: '480 BC', v: 'Bridged the Hellespont with boats, cut a canal through Athos, burned the Acropolis; beaten at Salamis, gone in 479.' }
			]
		},
		{
			id: 'egypt', en: 'Egypt', native: 'Kemet', color: '#3fb6c9', sign: '☥', signNote: 'The ankh, the sign of life.', motto: 'The oldest kingdom, now a Persian province.', seat: 'sais', side: 'egypt',
			edge: { lon: 29.0, lat: 30.75, glyph: 'ΑΙΓΥΠΤΟΣ' },
			traits: [
				{ k: 'Rule', v: 'A Persian satrap at Memphis since Cambyses (525); the Persian king reigned as Pharaoh.' },
				{ k: 'Mark', v: 'The Greeks’ land of wonders and old wisdom: its priests told Herodotus their kings went back 341 generations.' },
				{ k: '480 BC', v: 'Sent two hundred ships to Xerxes, its marines in reed-shield armour (Herodotus 7.89).' }
			]
		}
	],
	deities: [
		{ id: 'zeus', en: 'Zeus', native: 'Ζεύς', epithet: 'Cloud-Gatherer, Father of Gods and Men', domain: 'The sky, thunder, kings, oaths and guests', iconography: 'The thunderbolt in his raised hand, the eagle, the sceptre; a full beard and a bare chest.', temperament: 'Majestic and just in council, lustful and quick to anger at home.', color: '#e8c35a', lon: 22.358, lat: 40.086, ring: true, home: 'Olympus; Olympia; Dodona', note: 'Son of Cronus, who overthrew his father and the Titans and shared out the world: the sky to himself, the sea to Poseidon, the dead to Hades (Iliad 15.187–193; Hesiod).', sure: 'legend' },
		{ id: 'hera', en: 'Hera', native: 'Ἥρα', epithet: 'Cow-Eyed Queen of Heaven', domain: 'Marriage, women, the queenship of the gods', iconography: 'A tall crown (the polos), a veil, the sceptre; the peacock and the cow.', temperament: 'Proud and faithful; jealous and pitiless to her husband’s lovers and their children.', color: '#9b6fc4', lon: 22.358, lat: 40.086, ring: true, home: 'Samos; the Heraion of Argos', note: 'Zeus’s sister and wife, born at Samos. She hounded Heracles all his life.', sure: 'legend' },
		{ id: 'poseidon', en: 'Poseidon', native: 'Ποσειδῶν', epithet: 'Earth-Shaker', domain: 'The sea, earthquakes, horses', iconography: 'The trident; a chariot of horses over the waves; sea-dark hair.', temperament: 'Moody as the sea: generous, then wrathful (Odysseus learned it).', color: '#2f7fb0', lon: 22.358, lat: 40.086, ring: true, home: 'Isthmia; Sounion; Taenarum', note: 'Lost Athens to Athena and flooded the plain in his rage. The Greeks offered to him for wrecking the Persian fleet in the storms of 480.', sure: 'legend' },
		{ id: 'athena', en: 'Athena', native: 'Ἀθηνᾶ', epithet: 'Grey-Eyed, the Virgin (Parthenos)', domain: 'Wisdom, craft, war well planned, the city', iconography: 'Helmet pushed back, spear and round shield, the aegis with the Gorgon’s head; the owl; the olive.', temperament: 'Cool, clever, loyal to her heroes.', color: '#5b7fa8', lon: 22.358, lat: 40.086, ring: true, home: 'The Acropolis of Athens', note: 'Born in full armour from Zeus’s head. Her olive on the Acropolis, burned by the Persians, put out a new shoot the next day (Herodotus 8.55).', sure: 'legend' },
		{ id: 'apollo', en: 'Apollo', native: 'Ἀπόλλων', epithet: 'Far-Shooter, Phoebus the Bright', domain: 'Prophecy, music, healing, plague, the sun’s light', iconography: 'The silver bow and the lyre; the laurel; beardless, long-haired, beautiful.', temperament: 'Radiant and orderly; terrible when slighted.', color: '#f0c040', lon: 22.358, lat: 40.086, ring: true, home: 'Delphi; Delos; Didyma', note: 'Killed the serpent Python at Delphi and took its oracle. His Pythia told Athens to trust its wooden walls.', sure: 'legend' },
		{ id: 'artemis', en: 'Artemis', native: 'Ἄρτεμις', epithet: 'Mistress of Animals, Huntress', domain: 'The wild, the hunt, girls, childbirth, the moon', iconography: 'Short tunic, bow and quiver, a deer or hounds at her side; the crescent.', temperament: 'Fierce, chaste, swift to punish.', color: '#a9c6d9', lon: 22.358, lat: 40.086, ring: true, home: 'Ephesus; Brauron; Aulis', note: 'Apollo’s twin, born on Delos. The Athenians gave her a goat for every Persian killed at Marathon, and ran short.', sure: 'legend' },
		{ id: 'demeter', en: 'Demeter', native: 'Δημήτηρ', epithet: 'Mother of the Grain', domain: 'Grain, the harvest, the seasons', iconography: 'A sheaf of wheat, a torch, a veil; the serpent-drawn chariot.', temperament: 'Warm, and in grief implacable.', color: '#d9a24a', lon: 22.358, lat: 40.086, ring: true, home: 'Eleusis', note: 'When Hades took her daughter she let the earth starve until Zeus sent Persephone back for part of every year: the seasons.', sure: 'legend' },
		{ id: 'ares', en: 'Ares', native: 'Ἄρης', epithet: 'Bane of Men, the Sacker of Cities', domain: 'War’s fury and slaughter', iconography: 'Crested helmet, spear and shield; Fear and Terror his sons beside him.', temperament: 'Hot, brave, hated even by his father (Iliad 5.890).', color: '#a83232', lon: 22.358, lat: 40.086, ring: true, home: 'Thrace; the Areopagus at Athens', note: 'Aphrodite’s lover, caught with her in Hephaestus’s net to the laughter of the gods (Odyssey 8).', sure: 'legend' },
		{ id: 'aphrodite', en: 'Aphrodite', native: 'Ἀφροδίτη', epithet: 'Foam-Born, Golden, Laughter-Loving', domain: 'Desire, beauty, love', iconography: 'Nude or lightly veiled, the dove, the sparrow, the scallop shell, the girdle that makes anyone love.', temperament: 'Charming and merciless.', color: '#e58fb0', lon: 22.358, lat: 40.086, ring: true, home: 'Acrocorinth; Cythera; Paphos on Cyprus', note: 'Born from the sea-foam off Cythera and stepped ashore on Cyprus (Hesiod, Theogony 188–200). Paris gave her the golden apple, and Troy burned.', sure: 'legend' },
		{ id: 'hephaestus', en: 'Hephaestus', native: 'Ἥφαιστος', epithet: 'The Famous Lame One', domain: 'Fire, the forge, craftsmen', iconography: 'Hammer and tongs, the felt cap, the leather apron; a lame foot.', temperament: 'Patient, wronged, ingenious.', color: '#d06a2a', lon: 22.358, lat: 40.086, ring: true, home: 'Lemnos; the Hephaisteion at Athens', note: 'Thrown from Olympus, he fell all day and landed on Lemnos. He built the gods’ halls and Achilles’ shield.', sure: 'legend' },
		{ id: 'hermes', en: 'Hermes', native: 'Ἑρμῆς', epithet: 'Messenger, Slayer of Argus, Guide of Souls', domain: 'Travellers, traders, thieves, heralds, the road to the dead', iconography: 'Winged sandals and travel hat, the herald’s staff twined with snakes.', temperament: 'Witty, quick, a trickster from the cradle.', color: '#4aa37a', lon: 22.358, lat: 40.086, ring: true, home: 'Mount Kyllene', note: 'Born in a cave on Kyllene, he stole Apollo’s cattle the day he was born and invented the lyre to pay him back (Homeric Hymn to Hermes).', sure: 'legend' },
		{ id: 'dionysus', en: 'Dionysus', native: 'Διόνυσος', epithet: 'Bromios, the Loud-Roaring; Twice-Born', domain: 'Wine, ecstasy, theatre', iconography: 'The thyrsus (a fennel staff tipped with a pine cone), ivy crown, leopard skin; maenads and satyrs.', temperament: 'Joyous and dangerous: release, and madness.', color: '#7a3e8e', lon: 22.358, lat: 40.086, ring: true, home: 'Thebes; Naxos; the theatre at Athens', note: 'Born from Zeus’s thigh after his mother Semele burned up at the sight of Zeus. Found Ariadne abandoned on Naxos and married her.', sure: 'legend' },
		{ id: 'hades', en: 'Hades', native: 'ᾍδης', epithet: 'Lord of the Dead, the Unseen, Zeus of the Underworld', domain: 'The dead and the riches under the earth', iconography: 'The helmet of invisibility, the key, Cerberus at his side, a dark chariot.', temperament: 'Grim, just, unbending; the one god with no temple in most towns.', color: '#3b3346', lon: 22.485, lat: 36.45, home: 'The gate at Taenarum; the Acheron', note: 'Took Persephone down to be his queen. Not an Olympian: his house is below.', sure: 'legend' },
		{ id: 'pan', en: 'Pan', native: 'Πάν', epithet: 'Goat-Foot, Lord of the Wild Places', domain: 'Shepherds, flocks, the panic that falls on armies', iconography: 'Goat legs and horns, the reed pipes.', temperament: 'Lusty, playful, sudden.', color: '#8a7a3a', lon: 22.55, lat: 37.5, home: 'Arcadia; a cave under the Acropolis', note: 'Met the runner Pheidippides on Mount Parthenion before Marathon and asked why Athens neglected him; after the victory Athens gave him a cave and a cult (Herodotus 6.105).', sure: 'legend' },
		{ id: 'boreas', en: 'Boreas', native: 'Βορέας', epithet: 'The North Wind', domain: 'The north wind, winter', iconography: 'Winged, bearded, a conch, a cloak blown back; often shown stealing a girl.', temperament: 'Violent and loyal to his in-laws.', color: '#9fb7c9', lon: 24.0, lat: 41.4, home: 'Thrace', note: 'Married Oreithyia, an Athenian princess, so the Athenians prayed to their “son-in-law”; his storm off Pelion wrecked some four hundred Persian ships, and Athens built him a shrine by the Ilissus (Herodotus 7.189).', sure: 'legend' }
	],
	/* where each side's land lay in 480, for the wash and its borders (the leagues by Herodotus 7–9; the satrapies by the Behistun and Persepolis lists) */
	seeds: [
		{ side: 'athens', lon: 23.8, lat: 38.05, km: 60 },
		{ side: 'athens', lon: 24.0, lat: 37.78, km: 22 },
		{ side: 'sparta', lon: 22.45, lat: 36.95, km: 85 },
		{ side: 'sparta', lon: 21.95, lat: 37.1, km: 45 },
		{ side: 'corinth', lon: 22.85, lat: 37.88, km: 24 },
		{ side: 'aegina', lon: 23.48, lat: 37.73, km: 11 },
		{ side: 'argos', lon: 22.75, lat: 37.6, km: 30 },
		{ side: 'thebes', lon: 23.25, lat: 38.4, km: 55 },
		{ side: 'thessaly', lon: 22.2, lat: 39.45, km: 110 },
		{ side: 'macedon', lon: 22.3, lat: 40.75, km: 150 },
		{ side: 'league', lon: 23.27, lat: 38.21, km: 9 },
		{ side: 'league', lon: 23.35, lat: 38.0, km: 15 },
		{ side: 'league', lon: 23.33, lat: 37.52, km: 18 },
		{ side: 'league', lon: 22.72, lat: 37.98, km: 13 },
		{ side: 'league', lon: 22.3, lat: 37.55, km: 32 },
		{ side: 'league', lon: 21.55, lat: 37.75, km: 55 },
		{ side: 'league', lon: 23.75, lat: 38.5, km: 40 },
		{ side: 'league', lon: 22.55, lat: 38.55, km: 40 },
		{ side: 'league', lon: 25.45, lat: 37.05, km: 26 },
		{ side: 'league', lon: 24.43, lat: 36.72, km: 12 },
		{ side: 'medize', lon: 23.0, lat: 38.7, km: 16 },
		{ side: 'neutral', lon: 21.6, lat: 38.6, km: 75 },
		{ side: 'neutral', lon: 19.85, lat: 39.62, km: 26 },
		{ side: 'neutral', lon: 20.9, lat: 39.6, km: 70 },
		{ side: 'neutral', lon: 20.3, lat: 40.8, km: 80 },
		{ side: 'neutral', lon: 24.9, lat: 35.2, km: 150 },
		{ side: 'persia', lon: 28.04, lat: 38.49, km: 170 },
		{ side: 'persia', lon: 27.6, lat: 37.5, km: 90 },
		{ side: 'persia', lon: 26.6, lat: 39.4, km: 90 },
		{ side: 'persia', lon: 28.0, lat: 40.3, km: 120 },
		{ side: 'persia', lon: 30.5, lat: 39.3, km: 260 },
		{ side: 'persia', lon: 30.2, lat: 37.3, km: 200 },
		{ side: 'persia', lon: 33.0, lat: 38.0, km: 260 },
		{ side: 'persia', lon: 33.1, lat: 35.1, km: 110 },
		{ side: 'persia', lon: 28.1, lat: 36.3, km: 50 },
		{ side: 'persia', lon: 26.0, lat: 40.9, km: 110 },
		{ side: 'persia', lon: 24.4, lat: 41.3, km: 80 },
		{ side: 'persia', lon: 28.97, lat: 41.1, km: 90 },
		{ side: 'persia', lon: 34.5, lat: 41.2, km: 220 },
		{ side: 'egypt', lon: 30.8, lat: 30.6, km: 150 },
		{ side: 'egypt', lon: 32.3, lat: 30.8, km: 110 },
		{ side: 'egypt', lon: 29.6, lat: 30.8, km: 80 }
	],
	woods: [
		{ lon: 22.0, lat: 40.75, rx: 80, ry: 55, kind: 'pine' },
		{ lon: 21.15, lat: 39.75, rx: 40, ry: 110, kind: 'pine' },
		{ lon: 22.15, lat: 37.65, rx: 38, ry: 35, kind: 'pine' },
		{ lon: 24.6, lat: 41.5, rx: 110, ry: 40, kind: 'broad' },
		{ lon: 27.3, lat: 39.75, rx: 60, ry: 35, kind: 'pine' },
		{ lon: 30.0, lat: 36.9, rx: 100, ry: 40, kind: 'pine' },
		{ lon: 23.05, lat: 39.4, rx: 18, ry: 22, kind: 'broad' },
		{ lon: 23.65, lat: 38.7, rx: 22, ry: 30, kind: 'pine' },
		{ lon: 29.2, lat: 40.1, rx: 50, ry: 30, kind: 'broad' },
		{ lon: 21.75, lat: 38.75, rx: 40, ry: 35, kind: 'broad' },
		{ lon: 22.36, lat: 36.95, rx: 15, ry: 35, kind: 'pine' }
	],
	routes: [
		{ id: 'xerxes-army', en: 'Xerxes’ army, 480', color: '#8e4fb3', layer: 'military', note: 'From Sardis over the Hellespont bridges, the muster at Doriscus, along the Thracian coast to Therma, through Thessaly to Thermopylae and Athens.', pts: [[28.04, 38.49], [27.2, 39.3], [26.4, 40.2], [26.0, 40.87], [24.5, 40.9], [23.85, 40.6], [22.95, 40.64], [22.3, 40.1], [22.4, 39.6], [22.53, 38.8], [22.9, 38.55], [23.4, 38.15], [23.73, 37.98]] },
		{ id: 'xerxes-fleet', en: 'Xerxes’ fleet, 480', color: '#b07ad6', layer: 'military', note: 'Down the Hellespont, through the Athos canal, past Therma to the storm at Sepias, Artemisium, the Euripus, and into the straits of Salamis.', pts: [[26.4, 40.2], [25.9, 40.7], [24.6, 40.6], [23.93, 40.38], [23.5, 40.15], [23.1, 40.3], [22.95, 40.5], [23.2, 39.8], [23.25, 39.15], [23.2, 39.0], [23.6, 38.6], [24.0, 38.2], [23.9, 37.85], [23.66, 37.93], [23.55, 37.95]] },
		{ id: 'datis-490', en: 'Datis and Artaphernes, 490', color: '#c79bd9', layer: 'military', note: 'The first expedition: from Samos across the islands, Naxos burned, Delos spared, Eretria taken, the landing at Marathon.', pts: [[26.94, 37.69], [25.9, 37.4], [25.38, 37.1], [25.27, 37.4], [24.6, 37.9], [23.82, 38.39], [23.98, 38.12]] }
	],
	sites: [
		/* ———————————————— the gods: mountains, oracles, sanctuaries ———————————————— */
		{ id: 'olympus', en: 'Mount Olympus', native: 'Ὄλυμπος', lon: 22.358, lat: 40.086, layer: 'myth', model: 'peak', rank: 1, who: 'The Twelve', note: 'Home of the Twelve above the clouds, in bronze halls Hephaestus built, where they feast on nectar and ambrosia and Zeus holds council (Iliad 1; Hesiod). 2,918 m, the highest in Greece; Xerxes’ army passed under it into Thessaly. Altars to Zeus are dug on its peaks.', sure: 'legend' },
		{ id: 'delphi', en: 'Delphi', native: 'Δελφοί', lon: 22.501, lat: 38.482, layer: 'myth', model: 'oracle', rank: 1, who: 'Apollo', note: 'The navel of the world. The Pythia told the Athenians to trust a “wooden wall” and “divine Salamis” (Herodotus 7.141). When Persians came for its treasures, rocks fell from Parnassus and the god’s own heroes drove them off, the Delphians said (8.36–39). The Serpent Column of the victors stood here after 479.', sure: 'archaeology' },
		{ id: 'olympia', en: 'Olympia', native: 'Ὀλυμπία', lon: 21.63, lat: 37.638, layer: 'myth', model: 'theatre', rank: 1, who: 'Zeus', note: 'The Games went on in the very days of Thermopylae. Told the prize was only an olive wreath, a Persian cried: what men have you brought us to fight, who compete not for money but for honour! (Herodotus 8.26).', sure: 'archaeology' },
		{ id: 'dodona', en: 'Dodona', native: 'Δωδώνη', lon: 20.788, lat: 39.546, layer: 'myth', model: 'oracle', rank: 1, who: 'Zeus', note: 'The oldest oracle: Zeus heard in the rustle of a sacred oak, his priests the Selloi who slept on the ground (Iliad 16; Herodotus 2.55). Lead question tablets by the hundred are dug here.', sure: 'archaeology' },
		{ id: 'delos', en: 'Delos', native: 'Δῆλος', lon: 25.268, lat: 37.4, layer: 'myth', model: 'temple', rank: 1, who: 'Apollo and Artemis', note: 'Where Leto bore Apollo and Artemis under a palm. In 490 the Persian Datis spared it and burned three hundred talents of incense on its altar (Herodotus 6.97).', sure: 'archaeology' },
		{ id: 'eleusis', en: 'Eleusis', native: 'Ἐλευσίς', lon: 23.543, lat: 38.041, layer: 'myth', model: 'temple', rank: 1, who: 'Demeter and Persephone', note: 'The Mysteries of the mother and the stolen daughter. Before Salamis, with Attica empty, a cloud of dust and the Iacchus cry rose from Eleusis as if the procession walked, and drifted toward the Greek fleet (Herodotus 8.65).', sure: 'legend' },
		{ id: 'acropolis', en: 'The Acropolis', native: 'Ἀκρόπολις', lon: 23.7265, lat: 37.9715, layer: 'myth', model: 'temple', rank: 1, who: 'Athena', note: 'Athena won the city with an olive tree. In September 480 the Persians stormed it and burned the old temples; next day Athena’s burned olive had a new shoot a cubit long (Herodotus 8.55). The Parthenon rose on the ruins thirty years later.', sure: 'record' },
		{ id: 'sounion', en: 'Cape Sounion', native: 'Σούνιον', lon: 24.025, lat: 37.65, layer: 'myth', model: 'temple', rank: 2, who: 'Poseidon', note: 'Poseidon’s cape, the first and last of Attica a sailor saw; its temple was burned in 480 and raised again in marble about 444. Aegeus leapt from here into the sea named for him.', sure: 'archaeology' },
		{ id: 'isthmia', en: 'Isthmia', native: 'Ἴσθμια', lon: 22.993, lat: 37.916, layer: 'myth', model: 'theatre', rank: 2, who: 'Poseidon', note: 'Poseidon’s sanctuary and its games. Here the Greek cities met in 481, swore their league, and patched up their own wars (Herodotus 7.145).', sure: 'record' },
		{ id: 'epidaurus', en: 'Epidaurus', native: 'Ἐπίδαυρος', lon: 23.075, lat: 37.598, layer: 'myth', model: 'temple', rank: 3, who: 'Asclepius', note: 'The healer’s sanctuary: the sick slept in the abaton and the god came to them in dreams.', sure: 'archaeology' },
		{ id: 'didyma', en: 'Didyma', native: 'Δίδυμα', lon: 27.256, lat: 37.385, layer: 'myth', model: 'oracle', rank: 2, who: 'Apollo', note: 'Apollo’s oracle by Miletus, burned and robbed by the Persians in 494 after the Ionian revolt (Herodotus 6.19); its bronze Apollo carried off to Ecbatana.', sure: 'archaeology' },
		{ id: 'artemision', en: 'Temple of Artemis, Ephesus', native: 'Ἀρτεμίσιον', lon: 27.364, lat: 37.95, layer: 'myth', model: 'temple', rank: 2, who: 'Artemis', note: 'The greatest temple of the Greeks, its columns given by Croesus of Lydia; one of the Seven Wonders. Under Persian rule, untouched.', sure: 'archaeology' },
		{ id: 'heraion-samos', en: 'Heraion of Samos', native: 'Ἡραῖον', lon: 26.885, lat: 37.672, layer: 'myth', model: 'temple', rank: 3, who: 'Hera', note: 'Where Hera was born under a willow; her vast temple was one of the Samians’ three great works (Herodotus 3.60).', sure: 'archaeology' },
		{ id: 'samothrace', en: 'Samothrace', native: 'Σαμοθράκη', lon: 25.531, lat: 40.501, layer: 'myth', model: 'temple', rank: 3, who: 'The Great Gods', note: 'The Mysteries of the Kabeiroi, who saved sailors from storms; initiates swore silence. A Samothracian ship rammed an Athenian at Salamis (Herodotus 8.90).', sure: 'archaeology' },
		{ id: 'troy', en: 'Troy', native: 'Ἴλιον', lon: 26.239, lat: 39.957, layer: 'myth', model: 'polis', rank: 1, who: 'Priam, Hector, Helen', note: 'Homer’s city of the ten-year siege. On his march Xerxes climbed to Priam’s citadel and sacrificed a thousand oxen to Athena of Ilion (Herodotus 7.43). Whether the burned city at Hisarlik is Homer’s Troy is still argued.', sure: 'legend' },
		{ id: 'ida-crete', en: 'The Idaean Cave', native: 'Ἰδαῖον Ἄντρον', lon: 24.83, lat: 35.21, layer: 'myth', model: 'cave', rank: 2, who: 'Zeus', note: 'Where Rhea hid the infant Zeus from Cronus while the Kouretes clashed their shields over his cries.', sure: 'legend' },
		{ id: 'taenarum', en: 'Cape Taenarum', native: 'Ταίναρον', lon: 22.485, lat: 36.387, layer: 'myth', model: 'cave', rank: 2, who: 'Hades', note: 'A cave by Poseidon’s temple was a gate to the underworld: Heracles dragged up Cerberus here, and Orpheus went down for Eurydice.', sure: 'legend' },
		{ id: 'necromanteion', en: 'Oracle of the Dead, Acheron', native: 'Νεκυομαντεῖον', lon: 20.534, lat: 39.236, layer: 'myth', model: 'cave', rank: 3, who: 'Hades and Persephone', note: 'Where the river of woe meets the river of wailing; Periander called up his dead wife here (Herodotus 5.92).', sure: 'legend' },
		{ id: 'parnassus', en: 'Mount Parnassus', native: 'Παρνασσός', lon: 22.62, lat: 38.536, layer: 'myth', model: 'peak', rank: 3, who: 'Apollo, the Muses', note: 'Above Delphi; the Delphians hid in its Corycian cave in 480. Deucalion’s ark came to rest here after the flood.', sure: 'legend' },
		{ id: 'helicon', en: 'Mount Helicon', native: 'Ἑλικών', lon: 22.87, lat: 38.33, layer: 'myth', model: 'peak', rank: 3, who: 'The Muses', note: 'The Muses met Hesiod here and gave him the song of the gods (Theogony 22).', sure: 'legend' },
		{ id: 'ida-troad', en: 'Mount Ida of Troy', native: 'Ἴδη', lon: 26.85, lat: 39.7, layer: 'myth', model: 'peak', rank: 2, who: 'Zeus, Paris', note: 'Zeus watched the Trojan war from Gargaron, its summit, where Hera seduced him to turn his eyes away (Iliad 14). Paris judged the goddesses here. Xerxes marched under it in 480.', sure: 'legend' },
		{ id: 'athos', en: 'Mount Athos', native: 'Ἄθως', lon: 24.33, lat: 40.157, layer: 'myth', model: 'peak', rank: 2, who: 'Poseidon and the giant Athos', note: 'A rock the giant Athos hurled at Poseidon in the war of gods and giants. Its storms sank Mardonius’s fleet in 492, so Xerxes cut his canal behind it.', sure: 'legend' },
		{ id: 'kyllene', en: 'Mount Kyllene', native: 'Κυλλήνη', lon: 22.4, lat: 37.94, layer: 'myth', model: 'peak', rank: 3, who: 'Hermes', note: 'Hermes was born in a cave on its slope to the nymph Maia.', sure: 'legend' },
		{ id: 'cithaeron', en: 'Mount Cithaeron', native: 'Κιθαιρών', lon: 23.25, lat: 38.18, layer: 'myth', model: 'peak', rank: 3, who: 'Dionysus', note: 'Where the infant Oedipus was left to die, and the maenads tore Pentheus apart (Euripides, Bacchae). The Greek army camped on its foothills before Plataea.', sure: 'legend' },
		{ id: 'lykaion', en: 'Mount Lykaion', native: 'Λύκαιον', lon: 21.98, lat: 37.46, layer: 'myth', model: 'peak', rank: 3, who: 'Zeus', note: 'The Arcadians said Zeus was born here; its ash altar on the summit is dug, and its rites had dark tales of wolves.', sure: 'archaeology' },
		{ id: 'othrys', en: 'Mount Othrys', native: 'Ὄθρυς', lon: 22.62, lat: 39.03, layer: 'myth', model: 'peak', rank: 3, who: 'The Titans', note: 'The Titans’ stronghold through the ten years’ war with the Olympians across the Thessalian plain (Hesiod, Theogony 632).', sure: 'legend' },
		{ id: 'hymettus', en: 'Mount Hymettus', native: 'Ὑμηττός', lon: 23.82, lat: 37.93, layer: 'myth', model: 'peak', rank: 3, who: 'Zeus of the Rains', note: 'Athens’ honey mountain, with an altar to Zeus on its summit where pots of offerings are dug.', sure: 'archaeology' },
		{ id: 'aphaia', en: 'Temple of Aphaia', native: 'Ἀφαία', lon: 23.539, lat: 37.754, layer: 'myth', model: 'temple', rank: 3, who: 'Aphaia', note: 'Aegina’s new temple, just finished; its pediments show Aeginetan heroes at both wars of Troy.', sure: 'archaeology' },
		{ id: 'knossos', en: 'Knossos', native: 'Κνωσός', lon: 25.163, lat: 35.298, layer: 'myth', model: 'temple', rank: 1, who: 'Minos and the Minotaur', note: 'Minos’s palace and Daedalus’s Labyrinth, until Theseus killed the Minotaur by Ariadne’s thread. The Bronze Age palace is dug (Evans, from 1900). In 480 Delphi warned the Cretans to stay home.', sure: 'legend' },
		{ id: 'mycenae', en: 'Mycenae', native: 'Μυκῆναι', lon: 22.756, lat: 37.731, layer: 'myth', model: 'polis', rank: 2, who: 'Agamemnon', note: 'Agamemnon’s city behind the Lion Gate. Eighty Mycenaeans stood at Thermopylae, so Argos razed the town in 468.', sure: 'legend' },
		{ id: 'ithaca', en: 'Ithaca', native: 'Ἰθάκη', lon: 20.7, lat: 38.37, layer: 'myth', model: 'polis', rank: 3, who: 'Odysseus', note: 'The rocky island Odysseus spent twenty years coming home to.', sure: 'legend' },
		{ id: 'aulis', en: 'Aulis', native: 'Αὐλίς', lon: 23.6, lat: 38.425, layer: 'myth', model: 'temple', rank: 3, who: 'Artemis, Iphigenia', note: 'Where the thousand ships gathered for Troy and Agamemnon gave his daughter for a wind.', sure: 'legend' },
		{ id: 'pelion', en: 'Mount Pelion', native: 'Πήλιον', lon: 23.05, lat: 39.43, layer: 'myth', model: 'peak', rank: 3, who: 'Chiron', note: 'The Centaurs’ mountain; Chiron raised Achilles here. Off its cape the north wind wrecked some four hundred of Xerxes’ ships (Herodotus 7.188–190), after the Athenians prayed to Boreas, their in-law.', sure: 'legend' },
		{ id: 'sais-neith', en: 'Temple of Neith, Sais', lon: 30.77, lat: 30.97, layer: 'myth', model: 'temple', rank: 3, who: 'Neith', note: 'The Greeks took Neith for Athena. Its priests, said Plato, told Solon of Atlantis (Timaeus 21–25).', sure: 'legend' },

		/* ———————————————— the poleis, 480 BC ———————————————— */
		{ id: 'athens', en: 'Athens', native: 'Ἀθῆναι', lon: 23.7275, lat: 37.98, layer: 'political', model: 'capital', rank: 1, side: 'athens', who: 'Themistocles', note: 'Evacuated in 480: women and children to Troezen, Aegina and Salamis, the men to the ships. Burned twice by the Persians, in 480 and 479.', sure: 'record' },
		{ id: 'sparta', en: 'Sparta', native: 'Σπάρτη', lon: 22.43, lat: 37.08, layer: 'political', model: 'capital', rank: 1, side: 'sparta', who: 'Leonidas, then Pausanias', note: 'Five villages without a wall, over the helots of Laconia and Messenia; perhaps eight thousand full citizens (Herodotus 7.234).', sure: 'record' },
		{ id: 'corinth', en: 'Corinth', native: 'Κόρινθος', lon: 22.88, lat: 37.905, layer: 'political', model: 'capital', rank: 1, side: 'corinth', who: 'Adeimantus', note: 'Host of the League’s council at the Isthmus, and of the wall built across it in 480.', sure: 'record' },
		{ id: 'thebes', en: 'Thebes', native: 'Θῆβαι', lon: 23.32, lat: 38.32, layer: 'political', model: 'capital', rank: 1, side: 'thebes', who: 'Timagenidas and Attaginus', note: 'Head of Boeotia, and Mardonius’s base in 479; besieged by the Greeks after Plataea until it gave up its leaders.', sure: 'record' },
		{ id: 'argos', en: 'Argos', native: 'Ἄργος', lon: 22.72, lat: 37.63, layer: 'political', model: 'capital', rank: 2, side: 'argos', note: 'Neutral; some said it had secretly invited Xerxes (Herodotus 7.150–152).', sure: 'record' },
		{ id: 'aegina', en: 'Aegina', native: 'Αἴγινα', lon: 23.43, lat: 37.745, layer: 'political', model: 'capital', rank: 2, side: 'aegina', note: 'Thirty ships at Salamis, the best of the day.', sure: 'record' },
		{ id: 'larissa', en: 'Larissa', native: 'Λάρισα', lon: 22.418, lat: 39.639, layer: 'political', model: 'capital', rank: 2, side: 'thessaly', who: 'The Aleuadae', note: 'Seat of the Aleuadae, who invited Xerxes in.', sure: 'record' },
		{ id: 'aigai', en: 'Aigai', native: 'Αἰγαί', lon: 22.32, lat: 40.48, layer: 'political', model: 'capital', rank: 2, side: 'macedon', who: 'Alexander I', note: 'The Macedonian kings’ seat (Vergina), where they are buried.', sure: 'archaeology' },
		{ id: 'megara', en: 'Megara', native: 'Μέγαρα', lon: 23.35, lat: 38.0, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Twenty ships at Salamis; three thousand men at Plataea.', sure: 'record' },
		{ id: 'plataea', en: 'Plataea', native: 'Πλάταια', lon: 23.27, lat: 38.21, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'The one Boeotian town to fight beside Athens at Marathon; burned by Xerxes for it.', sure: 'record' },
		{ id: 'thespiae', en: 'Thespiae', native: 'Θεσπιαί', lon: 23.15, lat: 38.3, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Its seven hundred stayed with Leonidas to the end at Thermopylae.', sure: 'record' },
		{ id: 'troezen', en: 'Troezen', native: 'Τροιζήν', lon: 23.35, lat: 37.5, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Took in the Athenian women and children, and paid for their keep (Plutarch, Themistocles 10).', sure: 'record' },
		{ id: 'tegea', en: 'Tegea', native: 'Τεγέα', lon: 22.42, lat: 37.46, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Arcadia’s strongest city, beside Sparta at Plataea.', sure: 'record' },
		{ id: 'sicyon', en: 'Sicyon', native: 'Σικυών', lon: 22.72, lat: 37.98, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Fifteen ships at Salamis.', sure: 'record' },
		{ id: 'elis', en: 'Elis', native: 'Ἦλις', lon: 21.38, lat: 37.89, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Keeper of Olympia; its army reached Plataea too late, and banished its generals for it.', sure: 'record' },
		{ id: 'chalcis', en: 'Chalcis', native: 'Χαλκίς', lon: 23.6, lat: 38.463, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Euboea’s city on the Euripus; its men rowed twenty Athenian ships.', sure: 'record' },
		{ id: 'eretria', en: 'Eretria', native: 'Ἐρέτρια', lon: 23.79, lat: 38.39, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Burned by Datis in 490 for helping the Ionians, its people sent to Persia.', sure: 'record' },
		{ id: 'phocis', en: 'Elateia, Phocis', native: 'Ἐλάτεια', lon: 22.78, lat: 38.63, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'The Phocians held the mountain path at Thermopylae, and lost it; Xerxes burned their towns.', sure: 'record' },
		{ id: 'opus', en: 'Opus, Locris', native: 'Ὀποῦς', lon: 23.0, lat: 38.65, layer: 'political', model: 'polis', rank: 3, side: 'medize', note: 'The Locrians fought at Thermopylae, then went over.', sure: 'record' },
		{ id: 'corcyra', en: 'Corcyra', native: 'Κέρκυρα', lon: 19.92, lat: 39.62, layer: 'political', model: 'polis', rank: 2, side: 'neutral', note: 'Promised sixty ships and kept them off Cape Malea, waiting for the wind and the winner (Herodotus 7.168).', sure: 'record' },
		{ id: 'gortyn', en: 'Gortyn, Crete', native: 'Γόρτυν', lon: 24.947, lat: 35.063, layer: 'political', model: 'polis', rank: 3, side: 'neutral', note: 'The Cretans asked Delphi and were told to stay home.', sure: 'record' },
		{ id: 'naxos', en: 'Naxos', native: 'Νάξος', lon: 25.376, lat: 37.105, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'Burned by Datis in 490; in 480 its captain brought four ships over to the Greeks.', sure: 'record' },
		{ id: 'melos', en: 'Melos', native: 'Μῆλος', lon: 24.43, lat: 36.72, layer: 'political', model: 'polis', rank: 3, side: 'league', note: 'One of the few islanders to refuse earth and water.', sure: 'record' },
		{ id: 'sardis', en: 'Sardis', native: 'Σάρδεις', lon: 28.04, lat: 38.488, layer: 'political', model: 'capital', rank: 1, side: 'persia', who: 'Xerxes', note: 'Croesus’s old capital, the satrap’s seat and the western end of the Royal Road. Xerxes wintered here in 481 and set out in spring. The Ionians burned it in 498, which began it all.', sure: 'record' },
		{ id: 'miletus', en: 'Miletus', native: 'Μίλητος', lon: 27.278, lat: 37.53, layer: 'political', model: 'polis', rank: 2, side: 'persia', note: 'Led the Ionian revolt; razed by the Persians in 494, its people sent to the Tigris. Athens wept at a play about it and fined the poet.', sure: 'record' },
		{ id: 'halicarnassus', en: 'Halicarnassus', native: 'Ἁλικαρνασσός', lon: 27.424, lat: 37.038, layer: 'political', model: 'polis', rank: 3, side: 'persia', who: 'Queen Artemisia', note: 'Its queen Artemisia led five ships for Xerxes and was the one who told him not to fight at Salamis. “My men have become women, my women men.” Herodotus was born here.', sure: 'record' },
		{ id: 'samos', en: 'Samos', native: 'Σάμος', lon: 26.94, lat: 37.69, layer: 'political', model: 'polis', rank: 3, side: 'persia', note: 'Under a Persian-backed tyrant; the Samians asked the Greeks to come and free Ionia in 479.', sure: 'record' },
		{ id: 'mytilene', en: 'Mytilene', native: 'Μυτιλήνη', lon: 26.555, lat: 39.106, layer: 'political', model: 'polis', rank: 3, side: 'persia', note: 'Lesbos, Sappho’s island, rowing for the King.', sure: 'record' },
		{ id: 'abydos', en: 'Abydos', native: 'Ἄβυδος', lon: 26.4, lat: 40.2, layer: 'political', model: 'polis', rank: 3, side: 'persia', note: 'Where the bridges of boats crossed the Hellespont; Xerxes watched his army from a marble throne here, and wept that none would be alive in a hundred years (Herodotus 7.44–46).', sure: 'record' },
		{ id: 'byzantium', en: 'Byzantium', native: 'Βυζάντιον', lon: 28.977, lat: 41.008, layer: 'political', model: 'polis', rank: 3, side: 'persia', note: 'Holding the Bosporus for the King until Pausanias took it in 478.', sure: 'record' },
		{ id: 'sais', en: 'Sais', native: 'Sau', lon: 30.77, lat: 30.96, layer: 'political', model: 'capital', rank: 2, side: 'egypt', note: 'Capital of the last native dynasty, the Saite kings, who welcomed Greek soldiers and traders.', sure: 'record' },
		{ id: 'naukratis', en: 'Naukratis', native: 'Ναύκρατις', lon: 30.596, lat: 30.9, layer: 'political', model: 'polis', rank: 3, side: 'egypt', note: 'The Greeks’ one trading town in Egypt, given them by Pharaoh Amasis; Aegina, Samos and Miletus each had a temple there (Herodotus 2.178).', sure: 'archaeology' },
		{ id: 'pelusium', en: 'Pelusium', native: 'Πηλούσιον', lon: 32.57, lat: 31.04, layer: 'political', model: 'polis', rank: 3, side: 'egypt', note: 'The gate of Egypt, where Cambyses beat the last pharaoh in 525; Herodotus saw the skulls still on the field.', sure: 'record' },

		/* ———————————————— the wars with Persia ———————————————— */
		{ id: 'lade', en: 'Lade', native: 'Λάδη', lon: 27.22, lat: 37.5, layer: 'military', model: 'battle', rank: 3, date: '494 BC', note: 'The Ionian fleet broke up under Persian bribes and the Samians sailed away; the revolt ended.', sure: 'record' },
		{ id: 'marathon', en: 'Marathon', native: 'Μαραθών', lon: 23.98, lat: 38.12, layer: 'military', model: 'battle', rank: 1, date: '490 BC', note: 'Miltiades’ Athenians and Plataeans ran at the Persian landing and drove it into the sea; 192 Athenians fell, buried under the mound that still stands (Herodotus 6.102–117).', sure: 'record' },
		{ id: 'doriscus', en: 'Doriscus', native: 'Δορίσκος', lon: 26.0, lat: 40.87, layer: 'military', model: 'battle', rank: 3, date: '480 BC', note: 'Xerxes counted his army here by penning ten thousand men at a time in a fold (Herodotus 7.60). Herodotus’s 1.7 million is impossible; perhaps a tenth of that.', sure: 'record' },
		{ id: 'athos-canal', en: 'The Athos canal', lon: 23.93, lat: 40.38, layer: 'military', model: 'battle', rank: 2, date: '483–480 BC', note: 'Dug for three years across the neck of Athos, where Mardonius’s fleet had been wrecked in 492, so the ships need not round the cape. Its trace has been found by survey.', sure: 'archaeology' },
		{ id: 'tempe', en: 'Vale of Tempe', native: 'Τέμπη', lon: 22.58, lat: 39.89, layer: 'military', model: 'battle', rank: 3, date: '480 BC', note: 'Ten thousand Greeks held the gorge, then left when they learned of other passes; Thessaly went over.', sure: 'record' },
		{ id: 'thermopylae', en: 'Thermopylae', native: 'Θερμοπύλαι', lon: 22.536, lat: 38.797, layer: 'military', model: 'battle', rank: 1, date: '480 BC', note: 'Leonidas held the pass between mountain and sea for three days, until Ephialtes showed the Persians the path behind. “Go tell the Spartans, passer-by, that here, obedient to their word, we lie.”', sure: 'record' },
		{ id: 'artemisium', en: 'Artemisium', native: 'Ἀρτεμίσιον', lon: 23.23, lat: 39.0, layer: 'military', model: 'battle', rank: 2, date: '480 BC', note: 'The Greek fleet fought the Persian three days in the same days as Thermopylae, then fell back to Salamis.', sure: 'record' },
		{ id: 'salamis', en: 'Salamis', native: 'Σαλαμίς', lon: 23.53, lat: 37.95, layer: 'military', model: 'battle', rank: 1, date: '480 BC', note: 'Themistocles lured the Persian fleet into the straits with a false message, and the Greek triremes broke it while Xerxes watched from his throne on Mount Aegaleos (Herodotus 8.83–96; Aeschylus, The Persians, who fought there).', sure: 'record' },
		{ id: 'plataea-battle', en: 'Plataea', native: 'Πλάταια', lon: 23.29, lat: 38.19, layer: 'military', model: 'battle', rank: 2, date: '479 BC', note: 'The largest Greek army ever, under Pausanias, killed Mardonius and broke his army. The Persians never came again (Herodotus 9).', sure: 'record' },
		{ id: 'mycale', en: 'Mycale', native: 'Μυκάλη', lon: 27.16, lat: 37.65, layer: 'military', model: 'battle', rank: 3, date: '479 BC', note: 'The Greeks burned the Persian fleet beached under Mycale, the same day as Plataea it was said, and Ionia rose.', sure: 'record' }
	],
	names: [
		{ en: 'Attica', native: 'Ἀττική', lon: 23.85, lat: 38.12, kind: 'region' },
		{ en: 'Boeotia', native: 'Βοιωτία', lon: 23.15, lat: 38.42, kind: 'region' },
		{ en: 'Peloponnese', native: 'Πελοπόννησος', lon: 22.2, lat: 37.4, kind: 'region' },
		{ en: 'Laconia', native: 'Λακωνική', lon: 22.6, lat: 36.85, kind: 'region' },
		{ en: 'Messenia', native: 'Μεσσηνία', lon: 21.85, lat: 37.15, kind: 'region' },
		{ en: 'Arcadia', native: 'Ἀρκαδία', lon: 22.15, lat: 37.6, kind: 'region' },
		{ en: 'Aetolia', native: 'Αἰτωλία', lon: 21.65, lat: 38.7, kind: 'region' },
		{ en: 'Epirus', native: 'Ἤπειρος', lon: 20.75, lat: 39.75, kind: 'region' },
		{ en: 'Chalcidice', native: 'Χαλκιδική', lon: 23.45, lat: 40.25, kind: 'region' },
		{ en: 'Thrace', native: 'Θρᾴκη', lon: 25.4, lat: 41.3, kind: 'region' },
		{ en: 'Euboea', native: 'Εὔβοια', lon: 23.9, lat: 38.62, kind: 'region' },
		{ en: 'Cyclades', native: 'Κυκλάδες', lon: 25.0, lat: 37.0, kind: 'region' },
		{ en: 'Crete', native: 'Κρήτη', lon: 24.9, lat: 35.2, kind: 'region' },
		{ en: 'Ionia', native: 'Ἰωνία', lon: 27.6, lat: 38.3, kind: 'region' },
		{ en: 'Caria', native: 'Καρία', lon: 28.2, lat: 37.25, kind: 'region' },
		{ en: 'Lydia', native: 'Λυδία', lon: 28.6, lat: 38.8, kind: 'region' },
		{ en: 'Phrygia', native: 'Φρυγία', lon: 30.8, lat: 39.6, kind: 'region' },
		{ en: 'Lycia', native: 'Λυκία', lon: 29.8, lat: 36.6, kind: 'region' },
		{ en: 'Troad', native: 'Τρῳάς', lon: 26.6, lat: 39.75, kind: 'region' },
		{ en: 'Cyprus', native: 'Κύπρος', lon: 32.9, lat: 35.1, kind: 'region' },
		{ en: 'Nile Delta', lon: 31.3, lat: 30.75, kind: 'region' },
		{ en: 'Aegean Sea', native: 'Αἰγαῖον Πέλαγος', lon: 25.0, lat: 39.0, kind: 'sea' },
		{ en: 'Ionian Sea', native: 'Ἰόνιον Πέλαγος', lon: 20.0, lat: 37.4, kind: 'sea' },
		{ en: 'Sea of Crete', native: 'Κρητικὸν Πέλαγος', lon: 25.1, lat: 35.85, kind: 'sea' },
		{ en: 'Libyan Sea', native: 'Λιβυκὸν Πέλαγος', lon: 24.5, lat: 33.6, kind: 'sea' },
		{ en: 'Our Sea', native: 'ἡ ἡμετέρη θάλασσα', lon: 28.5, lat: 33.2, kind: 'sea' },
		{ en: 'Propontis', native: 'Προποντίς', lon: 28.0, lat: 40.7, kind: 'sea' },
		{ en: 'Hellespont', native: 'Ἑλλήσποντος', lon: 26.55, lat: 40.33, kind: 'sea' },
		{ en: 'Thessalian Plain', native: 'Θεσσαλικὸν πεδίον', lon: 22.15, lat: 39.5, kind: 'plain' },
		{ en: 'Lake Copais', native: 'Κωπαΐς', lon: 23.1, lat: 38.47, kind: 'lake' },
		{ en: 'Plain of Argos', lon: 22.75, lat: 37.62, kind: 'plain' },
		{ en: 'Plain of Marathon', lon: 23.97, lat: 38.14, kind: 'plain' },
		{ en: 'Rhodope', native: 'Ῥοδόπη', lon: 24.6, lat: 41.6, kind: 'range' },
		{ en: 'Mount Taygetus', native: 'Ταΰγετος', lon: 22.36, lat: 36.95, kind: 'peak', m: 2404 },
		{ en: 'Mount Smolikas', lon: 20.92, lat: 40.09, kind: 'peak', m: 2637 },
		{ en: 'Mount Ossa', native: 'Ὄσσα', lon: 22.68, lat: 39.8, kind: 'peak', m: 1978 },
		{ en: 'Mount Erymanthus', native: 'Ἐρύμανθος', lon: 21.8, lat: 37.97, kind: 'peak', m: 2224 },
		{ en: 'Mount Ida of Crete', native: 'Ἴδη', lon: 24.77, lat: 35.23, kind: 'peak', m: 2456 },
		{ en: 'White Mountains', native: 'Λευκὰ Ὄρη', lon: 24.0, lat: 35.3, kind: 'peak', m: 2453 },
		{ en: 'Mysian Olympus', native: 'Ὄλυμπος ὁ Μύσιος', lon: 29.2, lat: 40.07, kind: 'peak', m: 2543 },
		{ en: 'Mount Tmolus', native: 'Τμῶλος', lon: 28.1, lat: 38.4, kind: 'peak', m: 2159 },
		{ en: 'Taurus', native: 'Ταῦρος', lon: 32.6, lat: 37.2, kind: 'range' },
		{ en: 'Plain of Phrygia', lon: 31.4, lat: 39.0, kind: 'plain' },
		{ en: 'Libyan Desert', native: 'Λιβύη', lon: 27.0, lat: 30.1, kind: 'desert' },
		{ en: 'Hermus', native: 'Ἕρμος', lon: 27.6, lat: 38.65, kind: 'river' },
		{ en: 'Strymon', native: 'Στρυμών', lon: 23.65, lat: 41.1, kind: 'river' },
		{ en: 'Hebrus', native: 'Ἕβρος', lon: 26.3, lat: 41.4, kind: 'river' },
		{ en: 'Nile', native: 'Νεῖλος', lon: 31.1, lat: 30.3, kind: 'river' },
		{ en: 'Pontus Euxinus', native: 'Πόντος Εὔξεινος', lon: 31.5, lat: 42.6, kind: 'sea' },
		{ en: 'Adriatic', native: 'Ἀδρίας', lon: 18.0, lat: 41.9, kind: 'sea' },
		{ en: 'Illyria', native: 'Ἰλλυρία', lon: 19.9, lat: 41.4, kind: 'region' },
		{ en: 'Italy', native: 'Μεγάλη Ἑλλάς', lon: 17.2, lat: 40.6, kind: 'region' },
		{ en: 'Pindus', native: 'Πίνδος', lon: 21.25, lat: 39.65, kind: 'range' },
		{ en: 'Taygetus', native: 'Ταΰγετος', lon: 22.33, lat: 36.95, kind: 'range' }
	],
	sources: ['Herodotus, Histories 5–9', 'Aeschylus, The Persians (472 BC)', 'Thucydides 1; Plutarch, Themistocles and Aristides', 'Pausanias, Description of Greece', 'The Serpent Column inscription (Istanbul)', 'Excavations: Delphi, Olympia, Dodona, Delos, the Acropolis, Naukratis; the Athos canal survey']
};
