/**
 * Kingdom of the Lord: everyone goes by the name they had in their own language,
 * with the familiar English name small beside it (Heewon, 2026-12-24: “Petros instead of peter”).
 * This is the one list. The story page, the shelf and the kings board all read it.
 *
 * Hebrew names follow the sounds of the time of the kings, not modern Hebrew (Heewon, 2026-12-24:
 * “isnt david prnounced dawid?”). w for ו. b, k and p stay hard, because the soft v, kh and f
 * came in after the exile. q for ק and k for כ, h for ח and ה, ts for צ, sh for שׁ.
 * א and ע are silent here, with ’ only where two vowels would run together. The vowels come from
 * the pointed text at `ref`; a doubled y or sh is written once.
 * People from elsewhere go by the form in their own records, when there is one.
 * `scripts/check-kings-names.mjs` checks every Hebrew form against the verse named here,
 * and every spelling against the rule above.
 */

export type NameLang = 'he' | 'akk' | 'egy' | 'arc' | 'phn' | 'moa' | 'peo' | 'grc';

/**
 * text: the pointed Hebrew at `ref`. record: the person’s own language, from inscriptions.
 * reading: a form or an identification scholars argue about. ours: made for the series.
 */
export type NameSource = 'text' | 'record' | 'reading' | 'ours';

export type OriginalName = {
	/** What the story calls them. */
	name: string;
	/** The name in its own letters. Empty when the script is cuneiform or hieroglyphs. */
	script: string;
	/** The name most English readers know. */
	en: string;
	/** Korean Bible form (개역개정). */
	ko: string;
	lang: NameLang;
	source: NameSource;
	/** OSIS verse where the Hebrew text has the person. */
	ref?: string;
	/** Hebrew form at `ref`, when `script` is another language’s. */
	hebrew?: string;
	note?: string;
};

/** How often the small English name shows: at the first mention in a passage, at every mention, or never. */
export const SHOW_ENGLISH: 'first' | 'every' | 'off' = 'first';

type Row = [name: string, script: string, en: string, ko: string, ref: string, note?: string];

const HEBREW: Row[] = [
	// The first people
	['Adam', 'אָדָם', 'Adam', '아담', 'Gen.4.25'],
	['Hawwa', 'חַוָּה', 'Eve', '하와', 'Gen.3.20'],
	['Qayin', 'קַיִן', 'Cain', '가인', 'Gen.4.1'],
	['Hebel', 'הֶבֶל', 'Abel', '아벨', 'Gen.4.2'],
	['Noah', 'נֹחַ', 'Noah', '노아', 'Gen.6.8'],
	['Abram', 'אַבְרָם', 'Abram', '아브람', 'Gen.12.1'],
	['Abraham', 'אַבְרָהָם', 'Abraham', '아브라함', 'Gen.18.6'],
	['Sara', 'שָׂרָה', 'Sarah', '사라', 'Gen.18.6'],
	['Yitshaq', 'יִצְחָק', 'Isaac', '이삭', 'Gen.21.3'],
	['Ya’aqob', 'יַעֲקֹב', 'Jacob', '야곱', 'Gen.28.10'],
	['Esaw', 'עֵשָׂו', 'Esau', '에서', 'Gen.25.25'],
	['Yosep', 'יוֹסֵף', 'Joseph', '요셉', 'Gen.37.2'],
	['Potipar', 'פּוֹטִיפַר', 'Potiphar', '보디발', 'Gen.39.1', 'An Egyptian known only from the Hebrew text, so this is the Hebrew form.'],
	// Out of Egypt
	['Moshe', 'מֹשֶׁה', 'Moses', '모세', 'Exod.2.10'],
	['Aharon', 'אַהֲרֹן', 'Aaron', '아론', 'Exod.4.14'],
	['Betsalel', 'בְּצַלְאֵל', 'Bezalel', '브살렐', 'Exod.31.2'],
	['Yehoshua', 'יְהוֹשֻׁעַ', 'Joshua', '여호수아', 'Josh.1.1'],
	['Rahab', 'רָחָב', 'Rahab', '라합', 'Josh.2.1'],
	// The judges, and Rut
	['Debora', 'דְּבוֹרָה', 'Deborah', '드보라', 'Judg.4.4'],
	['Baraq', 'בָּרָק', 'Barak', '바락', 'Judg.4.6'],
	['Sisera', 'סִיסְרָא', 'Sisera', '시스라', 'Judg.4.2'],
	['Ya’el', 'יָעֵל', 'Jael', '야엘', 'Judg.4.17'],
	['Shimshon', 'שִׁמְשׁוֹן', 'Samson', '삼손', 'Judg.13.24'],
	['Delila', 'דְּלִילָה', 'Delilah', '들릴라', 'Judg.16.4'],
	['Noomi', 'נָעֳמִי', 'Naomi', '나오미', 'Ruth.1.2'],
	['Orpa', 'עָרְפָּה', 'Orpah', '오르바', 'Ruth.1.4'],
	['Rut', 'רוּת', 'Ruth', '룻', 'Ruth.1.4'],
	['Boaz', 'בֹּעַז', 'Boaz', '보아스', 'Ruth.2.1'],
	['Obed', 'עוֹבֵד', 'Obed', '오벳', 'Ruth.4.17'],
	['Yishai', 'יִשַׁי', 'Jesse', '이새', 'Ruth.4.17'],
	// Dawid’s house
	['Dawid', 'דָּוִד', 'David', '다윗', '1Kgs.1.1'],
	['Uriya', 'אוּרִיָּה', 'Uriah', '우리아', '2Sam.11.3'],
	['Bat-Sheba', 'בַּת־שֶׁבַע', 'Bathsheba', '밧세바', '1Kgs.1.11'],
	['Natan', 'נָתָן', 'Nathan', '나단', '1Kgs.1.10'],
	['Abishag', 'אֲבִישַׁג', 'Abishag', '아비삭', '1Kgs.1.3'],
	['Adoniyahu', 'אֲדֹנִיָּהוּ', 'Adonijah', '아도니야', '1Kgs.1.8'],
	['Yoab', 'יוֹאָב', 'Joab', '요압', '1Kgs.1.7'],
	['Ebyatar', 'אֶבְיָתָר', 'Abiathar', '아비아달', '1Kgs.1.7'],
	['Tsadoq', 'צָדוֹק', 'Zadok', '사독', '1Kgs.1.8'],
	['Benayahu', 'בְּנָיָהוּ', 'Benaiah', '브나야', '1Kgs.1.8'],
	['Shimi', 'שִׁמְעִי', 'Shimei', '시므이', '1Kgs.2.8'],
	['Shelomo', 'שְׁלֹמֹה', 'Solomon', '솔로몬', '1Kgs.1.10'],
	['Yedidyah', 'יְדִידְיָהּ', 'Jedidiah', '여디디야', '2Sam.12.25'],
	['Malkat-Sheba', 'מַלְכַּת־שְׁבָא', 'the Queen of Sheba', '스바 여왕', '1Kgs.10.1', 'A title, “queen of Sheba”: the Bible never gives her name. Ethiopia calls her Makeda (ማክዳ), Arabic tradition Bilqis (بلقيس).'],
	// The split
	['Rehabam', 'רְחַבְעָם', 'Rehoboam', '르호보암', '1Kgs.11.43'],
	['Yarobam', 'יָרָבְעָם', 'Jeroboam', '여로보암', '1Kgs.11.26'],
	['Ahiya', 'אֲחִיָּה', 'Ahijah', '아히야', '1Kgs.11.29'],
	['Abiya', 'אֲבִיָּה', 'Abijah', '아비야', '1Kgs.14.1'],
	['Abiyam', 'אֲבִיָּם', 'Abijam', '아비얌', '1Kgs.15.1'],
	['Nadab', 'נָדָב', 'Nadab', '나답', '1Kgs.15.25'],
	['Maaka', 'מַעֲכָה', 'Maachah', '마아가', '1Kgs.15.13'],
	['Asa', 'אָסָא', 'Asa', '아사', '1Kgs.15.8'],
	['Basha', 'בַּעְשָׁא', 'Baasha', '바아사', '1Kgs.15.16'],
	['Ela', 'אֵלָה', 'Elah', '엘라', '1Kgs.16.8'],
	['Zimri', 'זִמְרִי', 'Zimri', '시므리', '1Kgs.16.9'],
	['Tibni', 'תִּבְנִי', 'Tibni', '디브니', '1Kgs.16.21'],
	['Omri', 'עָמְרִי', 'Omri', '오므리', '1Kgs.16.16'],
	// Fire
	['Ahab', 'אַחְאָב', 'Ahab', '아합', '1Kgs.16.28'],
	['Izebel', 'אִיזֶבֶל', 'Jezebel', '이세벨', '1Kgs.16.31', 'The Hebrew spelling is hostile. Her own Phoenician name may have been closer to Izebul, “where is the prince?”, a cry to Baal; that is a reading, not a record.'],
	['Hiel', 'חִיאֵל', 'Hiel', '히엘', '1Kgs.16.34'],
	['Eliyahu', 'אֵלִיָּהוּ', 'Elijah', '엘리야', '1Kgs.17.1'],
	['Obadyahu', 'עֹבַדְיָהוּ', 'Obadiah', '오바댜', '1Kgs.18.3'],
	['Nabot', 'נָבוֹת', 'Naboth', '나봇', '1Kgs.21.1'],
	['Mikayehu', 'מִיכָיְהוּ', 'Micaiah', '미가야', '1Kgs.22.8'],
	['Yehoshapat', 'יְהוֹשָׁפָט', 'Jehoshaphat', '여호사밧', '1Kgs.22.2'],
	['Ahazyahu', 'אֲחַזְיָהוּ', 'Ahaziah', '아하시야', '2Kgs.8.25', 'Two kings, uncle and nephew: Ahab’s son in Samaria, and Atalya’s son in Jerusalem.'],
	['Yehoram', 'יְהוֹרָם', 'Jehoram', '여호람', '2Kgs.3.6', 'Two kings again, one in each capital. Both are also written Yoram.'],
	['Yoram', 'יוֹרָם', 'Joram', '요람', '2Kgs.9.16'],
	// The mantle
	['Elisha', 'אֱלִישָׁע', 'Elisha', '엘리사', '1Kgs.19.16'],
	['Gehazi', 'גֵּיחֲזִי', 'Gehazi', '게하시', '2Kgs.4.14'],
	['Naaman', 'נַעֲמָן', 'Naaman', '나아만', '2Kgs.5.1', 'An Aramean known only from the Hebrew text, so this is the Hebrew form.'],
	// The driving
	['Yehu', 'יֵהוּא', 'Jehu', '예후', '2Kgs.9.2'],
	['Yehonadab', 'יְהוֹנָדָב', 'Jehonadab', '여호나답', '2Kgs.10.15'],
	['Atalya', 'עֲתַלְיָה', 'Athaliah', '아달랴', '2Kgs.11.1'],
	['Yehosheba', 'יְהוֹשֶׁבַע', 'Jehosheba', '여호세바', '2Kgs.11.2'],
	['Yehoyada', 'יְהוֹיָדָע', 'Jehoiada', '여호야다', '2Kgs.11.4'],
	['Yoash', 'יוֹאָשׁ', 'Joash', '요아스', '2Kgs.11.2', 'Two kings again. The one hidden in the Temple is Judah’s; the one who weeps over Elisha is Israel’s.'],
	['Zekarya', 'זְכַרְיָה', 'Zechariah', '스가랴', '2Chr.24.20'],
	['Yehoahaz', 'יְהוֹאָחָז', 'Jehoahaz', '여호아하스', '2Kgs.13.1', 'Two kings: Yehu’s son in Samaria, and Yoshiyahu’s son in Jerusalem, who lasted three months.'],
	// Assyria
	['Yona', 'יוֹנָה', 'Jonah', '요나', 'Jonah.1.1'],
	['Amittai', 'אֲמִתַּי', 'Amittai', '아밋대', 'Jonah.1.1'],
	['Amos', 'עָמוֹס', 'Amos', '아모스', 'Amos.7.10'],
	['Amatsya', 'אֲמַצְיָה', 'Amaziah', '아마샤', 'Amos.7.10', 'A king of Judah, and also the priest of Bethel who sends Amos home.'],
	['Uzziyahu', 'עֻזִּיָּהוּ', 'Uzziah', '웃시야', 'Isa.6.1', 'Also called Azariah in 2 Kings.'],
	['Yotam', 'יוֹתָם', 'Jotham', '요담', '2Kgs.15.5'],
	['Shallum', 'שַׁלֻּם', 'Shallum', '살룸', '2Kgs.15.10'],
	['Menahem', 'מְנַחֵם', 'Menahem', '므나헴', '2Kgs.15.14'],
	['Peqahya', 'פְּקַחְיָה', 'Pekahiah', '브가히야', '2Kgs.15.22'],
	['Ahaz', 'אָחָז', 'Ahaz', '아하스', '2Kgs.16.1'],
	['Peqah', 'פֶּקַח', 'Pekah', '베가', '2Kgs.16.5'],
	['She’ar-Yashub', 'שְׁאָר יָשׁוּב', 'Shear-jashub', '스알야숩', 'Isa.7.3'],
	['Immanu-El', 'עִמָּנוּ אֵל', 'Immanuel', '임마누엘', 'Isa.7.14'],
	['Hoshea', 'הוֹשֵׁעַ', 'Hoshea', '호세아', '2Kgs.17.1'],
	['Hizqiyahu', 'חִזְקִיָּהוּ', 'Hezekiah', '히스기야', '2Kgs.19.1'],
	['Yeshayahu', 'יְשַׁעְיָהוּ', 'Isaiah', '이사야', '2Kgs.19.2'],
	// The scroll
	['Menashe', 'מְנַשֶּׁה', 'Manasseh', '므낫세', '2Kgs.21.1'],
	['Amon', 'אָמוֹן', 'Amon', '아몬', '2Kgs.21.18'],
	['Yoshiyahu', 'יֹאשִׁיָּהוּ', 'Josiah', '요시야', '2Kgs.22.1'],
	['Shapan', 'שָׁפָן', 'Shaphan', '사반', '2Kgs.22.3'],
	['Hilqiyahu', 'חִלְקִיָּהוּ', 'Hilkiah', '힐기야', '2Kgs.22.4'],
	['Hulda', 'חֻלְדָּה', 'Huldah', '훌다', '2Kgs.22.14'],
	['Yirmeyahu', 'יִרְמְיָהוּ', 'Jeremiah', '예레미야', 'Jer.1.1'],
	// Babylon
	['Yehoyaqim', 'יְהוֹיָקִים', 'Jehoiakim', '여호야김', '2Kgs.23.34'],
	['Baruk', 'בָּרוּךְ', 'Baruch', '바룩', 'Jer.36.4'],
	['Yehoyakin', 'יְהוֹיָכִין', 'Jehoiachin', '여호야긴', '2Kgs.24.8', 'Babylon’s ration tablets spell him Ya’u-kinu.'],
	['Nehushta', 'נְחֻשְׁתָּא', 'Nehushta', '느후스다', '2Kgs.24.8'],
	['Yehezqel', 'יְחֶזְקֵאל', 'Ezekiel', '에스겔', 'Ezek.1.3'],
	['Mattanya', 'מַתַּנְיָה', 'Mattaniah', '맛다니야', '2Kgs.24.17'],
	['Tsidqiyahu', 'צִדְקִיָּהוּ', 'Zedekiah', '시드기야', '2Kgs.24.17'],
	['Hananya', 'חֲנַנְיָה', 'Hananiah', '하나냐', 'Jer.28.1'],
	['Ebed-Melek', 'עֶבֶד־מֶלֶךְ', 'Ebed-melech', '에벳멜렉', 'Jer.38.7', 'It only means “servant of the king”. He is from Kush, and his own name is lost.'],
	['Gedalyahu', 'גְּדַלְיָהוּ', 'Gedaliah', '그달리야', '2Kgs.25.22'],
	['Yishmael', 'יִשְׁמָעֵאל', 'Ishmael', '이스마엘', '2Kgs.25.23'],
	['Yohanan', 'יוֹחָנָן', 'Johanan', '요하난', '2Kgs.25.23'],
	// Other people’s gods
	['Kemosh', 'כְּמוֹשׁ', 'Chemosh', '그모스', '1Kgs.11.7'],
	['Molek', 'מֹלֶךְ', 'Molech', '몰록', '1Kgs.11.7'],
	['Dagon', 'דָּגוֹן', 'Dagon', '다곤', 'Judg.16.23']
];

const ELSEWHERE: OriginalName[] = [
	{ name: 'Hirom', script: '𐤇𐤓𐤌', en: 'Hiram', ko: '히람', lang: 'phn', source: 'record', ref: '1Kgs.5.24', hebrew: 'חִירוֹם' },
	{ name: 'Shoshenq', script: '', en: 'Shishak', ko: '시삭', lang: 'egy', source: 'reading', ref: '1Kgs.14.25', hebrew: 'שִׁישַׁק', note: 'Usually taken to be Shoshenq I. His own list of conquered towns at Karnak doesn’t have Jerusalem on it.' },
	{ name: 'Itobaal', script: '', en: 'Ethbaal', ko: '엣바알', lang: 'phn', source: 'record', ref: '1Kgs.16.31', hebrew: 'אֶתְבַּעַל', note: 'Greek writers kept the Phoenician sound: Ithobalos.' },
	{ name: 'Bar-Hadad', script: '', en: 'Ben-hadad', ko: '벤하닷', lang: 'arc', source: 'reading', ref: '1Kgs.20.1', hebrew: 'בֶּן־הֲדַד', note: 'Aramaic “bar” is Hebrew “ben”, son. Assyria’s list of kings at Qarqar has a Hadadezer in Damascus at this date, so which Bar-Hadad fought Ahab is argued over.' },
	{ name: 'Mesha', script: '𐤌𐤔𐤏', en: 'Mesha', ko: '메사', lang: 'moa', source: 'reading', ref: '2Kgs.3.4', hebrew: 'מֵישַׁע', note: 'His own stone has only the consonants. Moabites probably said Mosha. The Hebrew vowels stay so that nobody takes him for Moshe.' },
	{ name: 'Raqyan', script: '', en: 'Rezin', ko: '르신', lang: 'arc', source: 'reading', ref: '2Kgs.16.5', hebrew: 'רְצִין', note: 'From Assyria’s records, which write Raqianu. The Hebrew has Retsin.' },
	{ name: 'Hazael', script: '𐤇𐤆𐤀𐤋', en: 'Hazael', ko: '하사엘', lang: 'arc', source: 'record', ref: '2Kgs.8.8', hebrew: 'חֲזָהאֵל' },
	{ name: 'Tukulti-apil-Esharra', script: '', en: 'Tiglath-pileser', ko: '디글랏 빌레셀', lang: 'akk', source: 'record', ref: '2Kgs.16.7', hebrew: 'תִּגְלַת פְּלֶסֶר' },
	{ name: 'Salmanu-ashared', script: '', en: 'Shalmaneser', ko: '살만에셀', lang: 'akk', source: 'record', ref: '2Kgs.17.3', hebrew: 'שַׁלְמַנְאֶסֶר' },
	{ name: 'Sharru-kin', script: '', en: 'Sargon', ko: '사르곤', lang: 'akk', source: 'record', ref: 'Isa.20.1', hebrew: 'סַרְגוֹן' },
	{ name: 'Sin-ahhe-eriba', script: '', en: 'Sennacherib', ko: '산헤립', lang: 'akk', source: 'record', ref: '2Kgs.18.13', hebrew: 'סַנְחֵרִיב' },
	{ name: 'Rab-shaqe', script: '', en: 'the Rabshakeh', ko: '랍사게', lang: 'akk', source: 'record', ref: '2Kgs.18.17', hebrew: 'רַב־שָׁקֵה', note: 'An office, chief cupbearer. Nobody wrote down his name.' },
	{ name: 'Marduk-apla-iddina', script: '', en: 'Merodach-baladan', ko: '므로닥발라단', lang: 'akk', source: 'record', ref: 'Isa.39.1', hebrew: 'מְרֹדַךְ בַּלְאֲדָן' },
	{ name: 'Nekau', script: '', en: 'Necho', ko: '느고', lang: 'egy', source: 'record', ref: '2Kgs.23.29', hebrew: 'נְכֹה' },
	{ name: 'Nabu-kudurri-usur', script: '', en: 'Nebuchadnezzar', ko: '느부갓네살', lang: 'akk', source: 'record', ref: '2Kgs.24.1', hebrew: 'נְבֻכַדְנֶאצַּר' },
	{ name: 'Nabu-zer-iddina', script: '', en: 'Nebuzaradan', ko: '느부사라단', lang: 'akk', source: 'record', ref: '2Kgs.25.8', hebrew: 'נְבוּזַרְאֲדָן' },
	{ name: 'Amel-Marduk', script: '', en: 'Evil-merodach', ko: '에윌므로닥', lang: 'akk', source: 'record', ref: '2Kgs.25.27', hebrew: 'אֱוִיל מְרֹדַךְ' },
	{ name: 'Bel-shar-usur', script: '', en: 'Belshazzar', ko: '벨사살', lang: 'akk', source: 'record', ref: 'Dan.5.1', hebrew: 'בֵּלְשַׁאצַּר' },
	{ name: 'Kurush', script: '𐎤𐎢𐎽𐎢𐏁', en: 'Cyrus', ko: '고레스', lang: 'peo', source: 'record', ref: 'Ezra.1.1', hebrew: 'כּוֹרֶשׁ' },
	{ name: 'Ahushunu', script: '', en: 'the guard', ko: '아후슈누', lang: 'akk', source: 'ours', note: 'A real Babylonian name, “their brother”, given to an invented man.' }
];

export const KINGS_NAMES: OriginalName[] = [
	...HEBREW.map(([name, script, en, ko, ref, note]): OriginalName => ({ name, script, en, ko, lang: 'he', source: 'text', ref, note })),
	...ELSEWHERE
];

export const LANG_LABEL: Record<NameLang, { en: string; ko: string }> = {
	he: { en: 'Hebrew', ko: '히브리어' },
	akk: { en: 'Akkadian', ko: '아카드어' },
	egy: { en: 'Egyptian', ko: '이집트어' },
	arc: { en: 'Aramaic', ko: '아람어' },
	phn: { en: 'Phoenician', ko: '페니키아어' },
	moa: { en: 'Moabite', ko: '모압어' },
	peo: { en: 'Old Persian', ko: '고대 페르시아어' },
	grc: { en: 'Greek', ko: '그리스어' }
};

export const SOURCE_LABEL: Record<NameSource, { en: string; ko: string }> = {
	text: { en: 'Hebrew text', ko: '히브리어 본문' },
	record: { en: 'Own records', ko: '당대 기록' },
	reading: { en: 'Argued over', ko: '이견 있음' },
	ours: { en: 'Invented person', ko: '창작 인물' }
};

const BY_NAME = new Map(KINGS_NAMES.map((n) => [n.name, n]));

export function originalName(name: string): OriginalName | undefined {
	return BY_NAME.get(name);
}

export type NamePart = { text: string; who?: OriginalName };

const PATTERN = new RegExp(
	`(?<![\\p{L}\\p{M}-])(${KINGS_NAMES.map((n) => n.name)
		.sort((a, b) => b.length - a.length)
		.join('|')})(?![\\p{L}\\p{M}])`,
	'gu'
);

/** Cut a line at the names in it. A name whose English form is the same comes back as plain text. */
export function splitNames(text: string): NamePart[] {
	const parts: NamePart[] = [];
	let at = 0;
	for (const m of text.matchAll(PATTERN)) {
		const who = BY_NAME.get(m[0]);
		if (!who || who.en === who.name) continue;
		if (m.index > at) parts.push({ text: text.slice(at, m.index) });
		parts.push({ text: m[0], who });
		at = m.index + m[0].length;
	}
	if (at < text.length) parts.push({ text: text.slice(at) });
	return parts;
}

export type NameMark = { text: string; who?: OriginalName; small?: boolean };

/** The same cut, with the small English marked: at the first mention after `before`, or as SHOW_ENGLISH says. */
export function markNames(text: string, before: string[] = []): NameMark[] {
	const seen = new Set<string>();
	if (SHOW_ENGLISH === 'first') {
		for (const line of before) for (const p of splitNames(line)) if (p.who) seen.add(p.who.name);
	}
	return splitNames(text).map((p) => {
		if (!p.who) return p;
		const small = SHOW_ENGLISH === 'every' || (SHOW_ENGLISH === 'first' && !seen.has(p.who.name));
		seen.add(p.who.name);
		return { ...p, small };
	});
}
