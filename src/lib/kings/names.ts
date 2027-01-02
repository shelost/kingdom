/**
 * YHWH, the Bible saga: everyone goes by the name they had in their own language,
 * with the familiar English name small beside it (Heewon, 2026-12-24: “Petros instead of peter”),
 * and so do the places, the peoples and the books of the Bible (Heewon, 2026-12-29: “convert all
 * names to the original pronunciations”). This is the one list. The story pages, the shelf and the
 * kings board all read it.
 *
 * Hebrew names follow the sounds of the time of the kings, not modern Hebrew (Heewon, 2026-12-24:
 * “isnt david prnounced dawid?”). w for ו. b, k and p stay hard, because the soft v, kh and f
 * came in after the exile. q for ק and k for כ, h for ח and ה, ts for צ, sh for שׁ.
 * א and ע are silent here, with ’ only where two vowels would run together. The vowels come from
 * the pointed text at `ref`; a doubled y, sh or ts is written once.
 * People from elsewhere go by the form in their own records, when there is one. Places go by the
 * Hebrew, foreign ones too, because these are the names the people telling the story used.
 * Modern words for the ancient world (Phoenician, Akkadian, the Babylonian Chronicle) stay English.
 * `scripts/check-kings-names.mjs` checks every Hebrew form against the verse named here,
 * and every spelling against the rule above.
 */

export type NameLang = 'he' | 'akk' | 'egy' | 'arc' | 'phn' | 'moa' | 'peo' | 'grc' | 'lat';

/**
 * text: the pointed Hebrew at `ref`. record: the person’s own language, from inscriptions.
 * reading: a form or an identification scholars argue about. ours: made for the series.
 */
export type NameSource = 'text' | 'record' | 'reading' | 'ours';

export type NameKind = 'person' | 'place' | 'people' | 'book';

export type OriginalName = {
	/** What the story calls them. */
	name: string;
	/** The name in its own letters. Empty when the script is cuneiform or hieroglyphs. */
	script: string;
	/** The name most English readers know. */
	en: string;
	/** Korean Bible form (개역개정). */
	ko: string;
	kind: NameKind;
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

const PEOPLE: Row[] = [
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
	['Yael', 'יָעֵל', 'Jael', '야엘', 'Judg.4.17'],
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
	['Immanu-El', 'עִמָּנוּ אֵל', 'Immanu-El', '임마누엘', 'Isa.7.14'],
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
	['Dagon', 'דָּגוֹן', 'Dagon', '다곤', 'Judg.16.23'],
	// Judges, Dawid’s part of the kingdom, Daniyel and the prophets
	['Kaleb', 'כָּלֵב', 'Caleb', '갈렙', 'Josh.14.6'],
	['Akan', 'עָכָן', 'Achan', '아간', 'Josh.7.1'],
	['Ehud', 'אֵהוּד', 'Ehud', '에훗', 'Judg.3.15'],
	['Eglon', 'עֶגְלוֹן', 'Eglon', '에글론', 'Judg.3.12'],
	['Gidon', 'גִּדְעוֹן', 'Gideon', '기드온', 'Judg.6.13'],
	['Yerubbaal', 'יְרֻבַּעַל', 'Jerubbaal', '여룹바알', 'Judg.6.32'],
	['Abimelek', 'אֲבִימֶלֶךְ', 'Abimelech', '아비멜렉', 'Judg.9.1'],
	['Yiptah', 'יִפְתָּח', 'Jephthah', '입다', 'Judg.11.1'],
	['Mika', 'מִיכָה', 'Micah', '미가', 'Mic.1.1'],
	['Nun', 'נוּן', 'Nun', '눈', 'Josh.1.1'],
	['Shemuel', 'שְׁמוּאֵל', 'Samuel', '사무엘', '1Sam.1.20'],
	['Sha’ul', 'שָׁאוּל', 'Saul', '사울', '1Sam.9.2'],
	['Yehonatan', 'יְהוֹנָתָן', 'Jonathan', '요나단', '1Sam.18.1'],
	['Mikal', 'מִיכַל', 'Michal', '미갈', '1Sam.14.49'],
	['Abshalom', 'אַבְשָׁלוֹם', 'Absalom', '압살롬', '2Sam.3.3'],
	['Tamar', 'תָּמָר', 'Tamar', '다말', '2Sam.13.1'],
	['Amnon', 'אַמְנוֹן', 'Amnon', '암논', '2Sam.3.2'],
	['Ahitopel', 'אֲחִיתֹפֶל', 'Ahithophel', '아히도벨', '2Sam.15.12'],
	['Abigayil', 'אֲבִיגַיִל', 'Abigail', '아비가일', '1Sam.25.14'],
	['Nabal', 'נָבָל', 'Nabal', '나발', '1Sam.25.3'],
	['Mepiboshet', 'מְפִיבֹשֶׁת', 'Mephibosheth', '므비보셋', '2Sam.4.4'],
	['Golyat', 'גָּלְיָת', 'Goliath', '골리앗', '1Sam.17.4'],
	['Eliab', 'אֱלִיאָב', 'Eliab', '엘리압', '1Sam.16.6'],
	['Akish', 'אָכִישׁ', 'Achish', '아기스', '1Sam.21.11'],
	['Doeg', 'דֹּאֵג', 'Doeg', '도엑', '1Sam.21.8'],
	['Abner', 'אַבְנֵר', 'Abner', '아브넬', '1Sam.17.55'],
	['Ish-Boshet', 'אִישׁ־בֹּשֶׁת', 'Ish-bosheth', '이스보셋', '2Sam.2.8'],
	['Asahel', 'עֲשָׂהאֵל', 'Asahel', '아사헬', '2Sam.2.18'],
	['Uzza', 'עֻזָּה', 'Uzzah', '웃사', '2Sam.6.7'],
	['Hushai', 'חוּשַׁי', 'Hushai', '후새', '2Sam.15.32'],
	['Barzillai', 'בַּרְזִלַּי', 'Barzillai', '바르실래', '2Sam.19.35'],
	['Elhanan', 'אֶלְחָנָן', 'Elhanan', '엘하난', '2Sam.21.19'],
	['Nimshi', 'נִמְשִׁי', 'Nimshi', '님시', '1Kgs.19.16'],
	['Shemer', 'שֶׁמֶר', 'Shemer', '세멜', '1Kgs.16.24'],
	['Mara', 'מָרָא', 'Mara', '마라', 'Ruth.1.20'],
	['Daniyel', 'דָּנִיֵּאל', 'Daniel', '다니엘', 'Dan.1.6'],
	['Mishael', 'מִישָׁאֵל', 'Mishael', '미사엘', 'Dan.1.6'],
	['Azarya', 'עֲזַרְיָה', 'Azariah', '아사랴', 'Dan.1.6'],
	['Belteshatsar', 'בֵּלְטְשַׁאצַּר', 'Belteshazzar', '벨드사살', 'Dan.1.7', 'The name Babylon gave Daniyel. In Akkadian it was probably Balatsu-usur, “guard his life”.'],
	['Shadrak', 'שַׁדְרַךְ', 'Shadrach', '사드락', 'Dan.1.7', 'The name Babylon gave Hananya. Nobody is sure what it was in Akkadian, so this is the Hebrew spelling.'],
	['Meshak', 'מֵישַׁךְ', 'Meshach', '메삭', 'Dan.1.7', 'The name Babylon gave Mishael, and just as unsure. It may be a joke on his own.'],
	['Abed-Nego', 'עֲבֵד־נְגוֹ', 'Abed-Nego', '아벳느고', 'Dan.1.7', 'The name Babylon gave Azarya. Probably “servant of Nabu”, with the god’s name spoiled on purpose.'],
	['Ashpenaz', 'אַשְׁפְּנַז', 'Ashpenaz', '아스부나스', 'Dan.1.3'],
	['Aryok', 'אַרְיוֹךְ', 'Arioch', '아리옥', 'Dan.2.14'],
	['Daryawesh', 'דָּרְיָוֶשׁ', 'Darius', '다리오', 'Dan.6.2', 'The Mede of the lions’ den. No record outside Daniel knows him. The Persian king of Haggai and Zechariah’s time has the same name in Hebrew, and goes here by his own, Darayawaush.'],
	['Gabriel', 'גַּבְרִיאֵל', 'Gabriel', '가브리엘', 'Dan.8.16'],
	['Mikael', 'מִיכָאֵל', 'Michael', '미가엘', 'Dan.10.13'],
	['Miryam', 'מִרְיָם', 'Miriam', '미리암', 'Exod.15.20'],
	['Shimon', 'שִׁמְעוֹן', 'Simeon', '시므온', 'Gen.29.33'],
	['Elazar', 'אֶלְעָזָר', 'Eleazar', '엘르아살', 'Exod.6.23'],
	['Diblayim', 'דִּבְלָיִם', 'Diblaim', '디블라임', 'Hos.1.3'],
	['Gomer', 'גֹּמֶר', 'Gomer', '고멜', 'Hos.1.3'],
	['Lo-Ruhama', 'לֹא־רֻחָמָה', 'Lo-ruhamah', '로루하마', 'Hos.1.6'],
	['Lo-Ammi', 'לֹא־עַמִּי', 'Lo-Ammi', '로암미', 'Hos.1.9'],
	['Yo’el', 'יוֹאֵל', 'Joel', '요엘', 'Joel.1.1'],
	['Obadya', 'עֹבַדְיָה', 'Obadiah', '오바댜', 'Obad.1.1', 'The prophet. Ahab’s steward has the longer form, Obadyahu.'],
	['Nahum', 'נַחוּם', 'Nahum', '나훔', 'Nah.1.1'],
	['Habaqquq', 'חֲבַקּוּק', 'Habakkuk', '하박국', 'Hab.1.1'],
	['Tsepanya', 'צְפַנְיָה', 'Zephaniah', '스바냐', 'Zeph.1.1'],
	['Haggai', 'חַגַּי', 'Haggai', '학개', 'Hag.1.1'],
	['Malaki', 'מַלְאָכִי', 'Malachi', '말라기', 'Mal.1.1'],
	['Zerubbabel', 'זְרֻבָּבֶל', 'Zerubbabel', '스룹바벨', 'Hag.1.1'],
	['Mitredat', 'מִתְרְדָת', 'Mithredath', '미드르닷', 'Ezra.1.8', 'A Persian name, Mithradata, “given by Mithra”, as Hebrew writers heard it.'],
	['Hanamel', 'חֲנַמְאֵל', 'Hanamel', '하나멜', 'Jer.32.7'],
	['Iyob', 'אִיּוֹב', 'Job', '욥', 'Ezek.14.14', 'Yehezqel puts him beside Noah and a Daniel as three good men.'],
	['Ezra', 'עֶזְרָא', 'Ezra', '에스라', 'Ezra.7.1'],
	['Nehemya', 'נְחֶמְיָה', 'Nehemiah', '느헤미야', 'Ezra.2.2']
];

const PLACES: Row[] = [
	['Yisrael', 'יִשְׂרָאֵל', 'Israel', '이스라엘', '1Kgs.12.20'],
	['Yehuda', 'יְהוּדָה', 'Judah', '유다', '1Kgs.12.20'],
	['Yerushalayim', 'יְרוּשָׁלַיִם', 'Jerusalem', '예루살렘', 'Jer.26.18', 'The text usually spells it a letter short, and older ears may have heard Yerushalem. This is the way it’s read out.'],
	['Tsiyon', 'צִיּוֹן', 'Zion', '시온', '2Sam.5.7'],
	['Shomeron', 'שֹׁמְרוֹן', 'Samaria', '사마리아', '1Kgs.13.32', 'Assyria wrote Samerina, so the second vowel was heard.'],
	['Babel', 'בָּבֶל', 'Babylon', '바벨론', '2Kgs.24.1', 'Hebrew has one word for the tower and the empire. The people who lived there said Babilu.'],
	['Ashur', 'אַשּׁוּר', 'Assyria', '앗수르', '2Kgs.17.6'],
	['Ninwe', 'נִינְוֵה', 'Nineveh', '니느웨', 'Jonah.1.2'],
	['Mitsrayim', 'מִצְרַיִם', 'Egypt', '애굽', 'Exod.1.5', 'The Hebrew name. Egyptians called it Kemet.'],
	['Paras', 'פָּרַס', 'Persia', '바사', 'Ezra.1.1'],
	['Madai', 'מָדַי', 'Media', '메대', 'Isa.21.2'],
	['Yawan', 'יָוָן', 'Greece', '헬라', 'Zech.9.13', 'From the Ionians, the Greeks who lived nearest.'],
	['Aram', 'אֲרָם', 'Aram', '아람', '2Kgs.5.1'],
	['Edom', 'אֱדוֹם', 'Edom', '에돔', 'Obad.1.1'],
	['Moab', 'מוֹאָב', 'Moab', '모압', 'Ruth.1.1'],
	['Ammon', 'עַמּוֹן', 'Ammon', '암몬', 'Judg.10.6'],
	['Midyan', 'מִדְיָן', 'Midian', '미디안', 'Judg.6.1'],
	['Kenaan', 'כְּנַעַן', 'Canaan', '가나안', 'Judg.4.2'],
	['Shinar', 'שִׁנְעָר', 'Shinar', '시날', 'Gen.10.10'],
	['Elam', 'עֵילָם', 'Elam', '엘람', 'Dan.8.2'],
	['Kush', 'כּוּשׁ', 'Kush', '구스', 'Isa.18.1'],
	['Sheba', 'שְׁבָא', 'Sheba', '스바', '1Kgs.10.1'],
	['Lebanon', 'לְבָנוֹן', 'Lebanon', '레바논', '2Kgs.19.23'],
	['Sinai', 'סִינַי', 'Sinai', '시내', 'Exod.19.2'],
	['Horeb', 'חֹרֵב', 'Horeb', '호렙', '1Kgs.19.8'],
	['Nebo', 'נְבוֹ', 'Nebo', '느보', 'Deut.34.1'],
	['Yarden', 'יַרְדֵּן', 'Jordan', '요단', 'Num.22.1'],
	['Yeriho', 'יְרִיחוֹ', 'Jericho', '여리고', 'Josh.2.1'],
	['Gilgal', 'גִּלְגָּל', 'Gilgal', '길갈', 'Josh.4.19'],
	['Ai', 'עַי', 'Ai', '아이', 'Josh.7.2'],
	['Akor', 'עָכוֹר', 'Achor', '아골', 'Josh.7.24'],
	['Gibon', 'גִּבְעוֹן', 'Gibeon', '기브온', 'Josh.9.17'],
	['Ayalon', 'אַיָּלוֹן', 'Ajalon', '아얄론', 'Josh.10.12'],
	['Maqqeda', 'מַקֵּדָה', 'Makkedah', '막게다', 'Josh.10.10'],
	['Shekem', 'שְׁכֶם', 'Shechem', '세겜', 'Gen.37.12'],
	['Gerizim', 'גְּרִזִים', 'Gerizim', '그리심', 'Deut.11.29'],
	['Tebets', 'תֵּבֵץ', 'Thebez', '데베스', 'Judg.9.50'],
	['Tabor', 'תָּבוֹר', 'Tabor', '다볼', 'Josh.19.34'],
	['Qishon', 'קִישׁוֹן', 'Kishon', '기손', 'Judg.4.7'],
	['Ta’nak', 'תַּעְנַךְ', 'Taanach', '다아낙', 'Josh.12.21'],
	['Harod', 'חֲרֹד', 'Harod', '하롯', 'Judg.7.1'],
	['Hatsor', 'חָצוֹר', 'Hazor', '하솔', 'Josh.11.1'],
	['Yizre’el', 'יִזְרְעֶאל', 'Jezreel', '이스르엘', '1Kgs.18.45'],
	['Tsora', 'צָרְעָה', 'Zorah', '소라', 'Josh.15.33'],
	['Tob', 'טוֹב', 'Tob', '돕', 'Judg.11.3'],
	['Layish', 'לַיִשׁ', 'Laish', '라이스', 'Judg.18.14'],
	['Dan', 'דָּן', 'Dan', '단', 'Judg.18.29'],
	['Soreq', 'שֹׂרֵק', 'Sorek', '소렉', 'Judg.16.4'],
	['Azza', 'עַזָּה', 'Gaza', '가사', 'Amos.1.6'],
	['Ashqelon', 'אַשְׁקְלוֹן', 'Ashkelon', '아스글론', 'Judg.1.18'],
	['Gat', 'גַּת', 'Gath', '가드', '1Sam.17.4'],
	['Gilad', 'גִּלְעָד', 'Gilead', '길르앗', 'Judg.11.1'],
	['Yabesh', 'יָבֵישׁ', 'Jabesh', '야베스', '1Sam.11.1'],
	['Shilo', 'שִׁלוֹ', 'Shiloh', '실로', 'Judg.21.19'],
	['Giba', 'גִּבְעָה', 'Gibeah', '기브아', 'Judg.19.14'],
	['Rama', 'רָמָה', 'Ramah', '라마', '1Sam.25.1'],
	['Mikmas', 'מִכְמָשׂ', 'Michmash', '믹마스', '1Sam.13.2'],
	['Bet-Lehem', 'בֵּית־לֶחֶם', 'Bethlehem', '베들레헴', 'Ruth.1.1'],
	['Nob', 'נֹב', 'Nob', '놉', '1Sam.21.2'],
	['Adullam', 'עֲדֻלָּם', 'Adullam', '아둘람', '1Sam.22.1'],
	['En-Gedi', 'עֵין־גֶּדִי', 'En-Gedi', '엔게디', '1Sam.24.1'],
	['Tsiqlag', 'צִקְלַג', 'Ziklag', '시글락', '1Sam.30.1'],
	['En-Dor', 'עֵין־דּוֹר', 'En-Dor', '엔돌', '1Sam.28.7'],
	['Gilboa', 'גִּלְבֹּעַ', 'Gilboa', '길보아', '1Sam.28.4'],
	['Bet-Shan', 'בֵּית־שָׁן', 'Beth Shan', '벧산', '1Sam.31.10'],
	['Hebron', 'חֶבְרוֹן', 'Hebron', '헤브론', '2Sam.2.11'],
	['Yebus', 'יְבוּס', 'Jebus', '여부스', 'Judg.19.10'],
	['Gihon', 'גִּחוֹן', 'Gihon', '기혼', '1Kgs.1.33'],
	['Qidron', 'קִדְרוֹן', 'Kidron', '기드론', '1Kgs.2.37'],
	['En-Rogel', 'עֵין־רֹגֵל', 'En-Rogel', '에느로겔', '1Kgs.1.9'],
	['Mahanayim', 'מַחֲנַיִם', 'Mahanaim', '마하나임', '2Sam.19.33'],
	['Rabba', 'רַבָּה', 'Rabbah', '랍바', '2Sam.11.1'],
	['Teqoa', 'תְּקוֹעַ', 'Tekoa', '드고아', 'Amos.1.1'],
	['Binyamin', 'בִּנְיָמִן', 'Benjamin', '베냐민', 'Judg.20.12'],
	['Eprayim', 'אֶפְרַיִם', 'Ephraim', '에브라임', 'Judg.8.1'],
	['Naptali', 'נַפְתָּלִי', 'Naphtali', '납달리', 'Judg.4.6'],
	['Bet-El', 'בֵּית־אֵל', 'Bethel', '벧엘', '1Kgs.12.29'],
	['Tsor', 'צֹר', 'Tyre', '두로', '1Kgs.7.13'],
	['Tsidon', 'צִידוֹן', 'Sidon', '시돈', '1Kgs.17.9'],
	['Tsarepat', 'צָרְפַת', 'Zarephath', '사르밧', '1Kgs.17.9'],
	['Kerit', 'כְּרִית', 'Cherith', '그릿', '1Kgs.17.3'],
	['Karmel', 'כַּרְמֶל', 'Carmel', '갈멜', '1Kgs.18.19'],
	['Ramot-Gilad', 'רָמֹת־גִּלְעָד', 'Ramoth-gilead', '길르앗 라못', '1Kgs.4.13'],
	['Shunem', 'שׁוּנֵם', 'Shunem', '수넴', '2Kgs.4.8'],
	['Dotan', 'דֹּתָן', 'Dothan', '도단', '2Kgs.6.13'],
	['Dammeseq', 'דַּמֶּשֶׂק', 'Damascus', '다메섹', '2Kgs.5.12'],
	['Parpar', 'פַרְפַּר', 'Pharpar', '바르발', '2Kgs.5.12'],
	['Megiddo', 'מְגִדּוֹ', 'Megiddo', '므깃도', '2Kgs.23.29'],
	['Lakish', 'לָכִישׁ', 'Lachish', '라기스', '2Kgs.19.8'],
	['Anatot', 'עֲנָתוֹת', 'Anathoth', '아나돗', 'Jer.1.1'],
	['Mitspa', 'מִצְפָּה', 'Mizpah', '미스바', '2Kgs.25.23'],
	['Ribla', 'רִבְלָה', 'Riblah', '리블라', '2Kgs.25.21'],
	['Karkemish', 'כַּרְכְּמִישׁ', 'Carchemish', '갈그미스', '2Chr.35.20'],
	['Tarshish', 'תַּרְשִׁישׁ', 'Tarshish', '다시스', 'Jonah.1.3'],
	['Eden', 'עֵדֶן', 'Eden', '에덴', 'Gen.2.8'],
	['Ur', 'אוּר', 'Ur', '우르', 'Gen.11.28'],
	['Galil', 'גָּלִיל', 'Galilee', '갈릴리', 'Josh.20.7'],
	['Perat', 'פְּרָת', 'Euphrates', '유브라데', 'Gen.2.14'],
	['Hiddeqel', 'חִדֶּקֶל', 'Tigris', '힛데겔', 'Gen.2.14'],
	['Shushan', 'שׁוּשַׁן', 'Susa', '수산', 'Dan.8.2'],
	['Tema', 'תֵּימָא', 'Tayma', '데마', 'Isa.21.14'],
	['Dura', 'דּוּרָא', 'Dura', '두라', 'Dan.3.1'],
	['Ulai', 'אוּלַי', 'Ulai', '을래', 'Dan.8.2'],
	['Tel-Abib', 'תֵּל־אָבִיב', 'Tel-Abib', '델아빕', 'Ezek.3.15'],
	['Kebar', 'כְּבָר', 'Chebar', '그발', 'Ezek.1.1'],
	['Moreshet', 'מוֹרֶשֶׁת', 'Moresheth', '모레셋', 'Mic.1.14']
];

/** Peoples, and the titles, gods and pillars that come with them. */
const PEOPLES: Row[] = [
	['Pelishtim', 'פְּלִשְׁתִּים', 'Philistines', '블레셋 사람들', 'Judg.13.1'],
	['Pelishti', 'פְּלִשְׁתִּי', 'Philistine', '블레셋 사람', '1Sam.17.8'],
	['Kasdim', 'כַּשְׂדִּים', 'Chaldeans', '갈대아', 'Gen.11.28', 'The people of southern Babylonia, and the usual Hebrew word for Babylon’s soldiers and wise men.'],
	['Arammim', 'אֲרַמִּים', 'Arameans', '아람 사람들', '2Kgs.8.28'],
	['Moabi', 'מוֹאָבִי', 'Moabite', '모압 사람', 'Deut.23.4'],
	['Moabiya', 'מוֹאֲבִיָּה', 'Moabite', '모압 여인', 'Ruth.2.6'],
	['Moabim', 'מֹאָבִים', 'Moabites', '모압 사람들', 'Deut.2.11'],
	['Hitti', 'חִתִּי', 'Hittite', '헷 사람', '2Sam.11.3'],
	['Amaleqi', 'עֲמָלֵקִי', 'Amalekite', '아말렉 사람', '2Sam.1.8'],
	['Yebusi', 'יְבוּסִי', 'Jebusites', '여부스 사람', 'Judg.19.11'],
	['Gibonim', 'גִּבְעֹנִים', 'Gibeonites', '기브온 사람들', '2Sam.21.1'],
	['Qeni', 'קֵינִי', 'Kenites', '겐 사람', 'Judg.1.16'],
	['Lewi', 'לֵוִי', 'Levite', '레위 사람', 'Judg.17.7'],
	['Lewiyim', 'לְוִיִּם', 'Levites', '레위 사람들', 'Deut.31.25'],
	['Tsidonim', 'צִידֹנִים', 'Sidonians', '시돈 사람들', '1Kgs.16.31'],
	['Kushi', 'כּוּשִׁי', 'Ethiopian', '구스 사람', 'Jer.38.7'],
	['Tishbi', 'תִּשְׁבִּי', 'Tishbite', '디셉 사람', '1Kgs.17.1'],
	['Anaqim', 'עֲנָקִים', 'Anakim', '아낙 자손', 'Deut.1.28'],
	['Paro', 'פַּרְעֹה', 'Pharaoh', '바로', 'Gen.41.1', 'Not a name. It’s Egyptian for “great house”, the way people say “the Palace”.'],
	['Baal', 'בַּעַל', 'Baal', '바알', '1Kgs.18.21'],
	['Ashera', 'אֲשֵׁרָה', 'Asherah', '아세라', 'Judg.6.25'],
	['Yakin', 'יָכִין', 'Jachin', '야긴', '1Kgs.7.21']
];

/** Books of the Bible that aren’t named after anyone. The rest are under the person: Yehoshua, Shemuel, Daniyel. */
const BOOKS: Row[] = [
	['Bereshit', 'בְּרֵאשִׁית', 'Genesis', '창세기', 'Gen.1.1', '“In the beginning”, its first word.'],
	['Shemot', 'שְׁמוֹת', 'Exodus', '출애굽기', 'Exod.1.1', '“Names”, from its first line.'],
	['Debarim', 'דְּבָרִים', 'Deuteronomy', '신명기', 'Deut.1.1', '“Words”, from its first line.'],
	['Shopetim', 'שֹׁפְטִים', 'Judges', '사사기', 'Judg.2.16'],
	['Melakim', 'מְלָכִים', 'Kings', '열왕기', '1Kgs.3.13'],
	['Dibre-Hayamim', 'דִּבְרֵי־הַיָּמִים', 'Chronicles', '역대기', '1Kgs.14.19', '“The matters of the days”.'],
	['Qohelet', 'קֹהֶלֶת', 'Ecclesiastes', '전도서', 'Eccl.1.1'],
	['Eka', 'אֵיכָה', 'Lamentations', '예레미야애가', 'Lam.1.1', '“How”, its first word.']
];

const ELSEWHERE: OriginalName[] = ([
	{ name: 'YHWH', script: 'יהוה', en: 'the LORD', ko: '여호와', lang: 'he', source: 'text', ref: 'Exod.3.15', hebrew: 'יְהוָה', note: 'The four letters of God’s own name. Readers stopped saying it aloud long ago, so its vowels were lost, and English Bibles print “the LORD” where it stands. Most scholars think it was said Yahweh. In people’s names it’s short: Yeho-, -yahu, -ya.' },
	{ name: 'Tehillim', script: 'תְּהִלִּים', en: 'Psalms', ko: '시편', kind: 'book', lang: 'he', source: 'text', note: '“Praises”. The title isn’t in the text itself. It’s what its readers came to call it.' },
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
	{ name: 'Nabu-na’id', script: '', en: 'Nabonidus', ko: '나보니두스', lang: 'akk', source: 'record', note: 'Bel-shar-usur’s father, and the last king of Babylon by its own lists. The Bible doesn’t mention him.' },
	{ name: 'Ugbaru', script: '', en: 'Gubaru', ko: '우그바루', lang: 'akk', source: 'record', note: 'The general who took Babylon for Kurush, by the Babylonian Chronicle. Greek writers call him Gobryas.' },
	{ name: 'Darayawaush', script: '𐎭𐎠𐎼𐎹𐎺𐎢𐏁', en: 'Darius', ko: '다리오', lang: 'peo', source: 'record', ref: 'Hag.1.1', hebrew: 'דָּרְיָוֶשׁ', note: 'Darius I of Persia, who let the Temple be finished. Not the Mede of the lions’ den, whom Daniel calls Daryawesh.' },
	{ name: 'Antiochos', script: 'Ἀντίοχος', en: 'Antiochus', ko: '안티오코스', lang: 'grc', source: 'record' },
	{ name: 'Matthaios', script: 'Μαθθαῖος', en: 'Matthew', ko: '마태', lang: 'grc', source: 'record' },
	{ name: 'Yeshua', script: 'יֵשׁוּעַ', en: 'Jesus', ko: '예수', lang: 'he', source: 'reading', ref: 'Ezra.3.2', note: 'The everyday form of Yehoshua in later Hebrew and Aramaic. The Greek of the New Testament has Iesous.' },
	// Son and Apostles. Galileans go by Hebrew or Aramaic names, and everyone who used a Greek or Latin one by that.
	{ name: 'Petros', script: 'Πέτρος', en: 'Peter', ko: '베드로', lang: 'grc', source: 'record', note: '“Rock”. His own name was Shimon. Yeshua nicknamed him Kepa, which is the same word in Aramaic, and Greek speakers translated it.' },
	{ name: 'Paulos', script: 'Παῦλος', en: 'Paul', ko: '바울', lang: 'grc', source: 'record', note: 'How he signs his letters. At home he was Sha’ul, after the king.' },
	{ name: 'Markos', script: 'Μᾶρκος', en: 'Mark', ko: '마가', lang: 'grc', source: 'record' },
	{ name: 'Loukas', script: 'Λουκᾶς', en: 'Luke', ko: '누가', lang: 'grc', source: 'record' },
	{ name: 'Stephanos', script: 'Στέφανος', en: 'Stephen', ko: '스데반', lang: 'grc', source: 'record' },
	{ name: 'Priskilla', script: 'Πρίσκιλλα', en: 'Priscilla', ko: '브리스길라', lang: 'grc', source: 'record' },
	{ name: 'Akylas', script: 'Ἀκύλας', en: 'Aquila', ko: '아굴라', lang: 'grc', source: 'record' },
	{ name: 'Lydia', script: 'Λυδία', en: 'Lydia', ko: '루디아', lang: 'grc', source: 'record' },
	{ name: 'Qayyapa', script: 'קיפא', en: 'Caiaphas', ko: '가야바', lang: 'arc', source: 'reading', note: 'The high priest. The Greek has Kaiaphas. An ossuary found in Jerusalem has the family’s name in these letters, without the vowels.' },
	{ name: 'Pilatus', script: 'PILATVS', en: 'Pilate', ko: '빌라도', lang: 'lat', source: 'record', note: 'The Roman governor. His name is on a stone he put up at Caesarea.' },
	{ name: 'Cornelius', script: 'CORNELIVS', en: 'Cornelius', ko: '고넬료', lang: 'lat', source: 'record' },
	{ name: 'Nero', script: 'NERO', en: 'Nero', ko: '네로', lang: 'lat', source: 'record' },
	{ name: 'Natsrat', script: 'נצרת', en: 'Nazareth', ko: '나사렛', kind: 'place', lang: 'he', source: 'reading', note: 'Too small for the Hebrew Bible to mention. The letters are on a stone list of priests’ villages from a few centuries later, and the vowels are a guess.' },
	{ name: 'Kepar-Nahum', script: 'כְּפַר נַחוּם', en: 'Capernaum', ko: '가버나움', kind: 'place', lang: 'he', source: 'reading', note: '“Nahum’s village”.' },
	{ name: 'Magdala', script: 'מַגְדְּלָא', en: 'Magdala', ko: '막달라', kind: 'place', lang: 'arc', source: 'reading' },
	{ name: 'Gat-Shemanim', script: 'גַּת שְׁמָנִים', en: 'Gethsemane', ko: '겟세마네', kind: 'place', lang: 'he', source: 'reading', note: '“Oil press”, as most scholars read the Greek Gethsemani.' },
	{ name: 'Gulgolta', script: 'גֻּלְגָּלְתָּא', en: 'Golgotha', ko: '골고다', kind: 'place', lang: 'arc', source: 'reading', note: '“The skull”.' },
	{ name: 'Roma', script: 'ROMA', en: 'Rome', ko: '로마', kind: 'place', lang: 'lat', source: 'record' },
	{ name: 'Antiocheia', script: 'Ἀντιόχεια', en: 'Antioch', ko: '안디옥', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Philippoi', script: 'Φίλιπποι', en: 'Philippi', ko: '빌립보', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Thessalonike', script: 'Θεσσαλονίκη', en: 'Thessalonica', ko: '데살로니가', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Athenai', script: 'Ἀθῆναι', en: 'Athens', ko: '아덴', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Korinthos', script: 'Κόρινθος', en: 'Corinth', ko: '고린도', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Ephesos', script: 'Ἔφεσος', en: 'Ephesus', ko: '에베소', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Melite', script: 'Μελίτη', en: 'Malta', ko: '멜리데', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Patmos', script: 'Πάτμος', en: 'Patmos', ko: '밧모', kind: 'place', lang: 'grc', source: 'record' },
	{ name: 'Praxeis', script: 'Πράξεις', en: 'Acts', ko: '사도행전', kind: 'book', lang: 'grc', source: 'record', note: '“Deeds”. Its title in Greek is Praxeis Apostolon.' },
	{ name: 'Apokalypsis', script: 'Ἀποκάλυψις', en: 'Revelation', ko: '요한계시록', kind: 'book', lang: 'grc', source: 'record', note: '“Taking the cover off”, its first word.' },
	{ name: 'Ahushunu', script: '', en: 'the guard', ko: '아후슈누', lang: 'akk', source: 'ours', note: 'A real Babylonian name, “their brother”, given to an invented man.' }
] as (Omit<OriginalName, 'kind'> & { kind?: NameKind })[]).map((n) => ({ ...n, kind: n.kind ?? 'person' }));

export const KINGS_NAMES: OriginalName[] = [
	...(
		[
			[PEOPLE, 'person'],
			[PLACES, 'place'],
			[PEOPLES, 'people'],
			[BOOKS, 'book']
		] as [Row[], NameKind][]
	).flatMap(([rows, kind]) =>
		rows.map(([name, script, en, ko, ref, note]): OriginalName => ({ name, script, en, ko, kind, lang: 'he', source: 'text', ref, note }))
	),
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
	grc: { en: 'Greek', ko: '그리스어' },
	lat: { en: 'Latin', ko: '라틴어' }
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

/** Every name that comes up in a text, in the order of the list. */
export function namesIn(text: string): OriginalName[] {
	const found = new Set([...text.matchAll(PATTERN)].map((m) => m[0]));
	return KINGS_NAMES.filter((n) => found.has(n.name));
}

/** Cut a line at the names in it. A name whose English form is the same comes back as plain text. */
export function splitNames(text: string, english: Record<string, string> = {}): NamePart[] {
	const parts: NamePart[] = [];
	let at = 0;
	for (const m of text.matchAll(PATTERN)) {
		const own = BY_NAME.get(m[0]);
		const who = own && english[own.name] ? { ...own, en: english[own.name]! } : own;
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
export function markNames(text: string, before: string[] = [], english: Record<string, string> = {}): NameMark[] {
	const seen = new Set<string>();
	if (SHOW_ENGLISH === 'first') {
		for (const line of before) for (const p of splitNames(line, english)) if (p.who) seen.add(p.who.name);
	}
	return splitNames(text, english).map((p) => {
		if (!p.who) return p;
		const small = SHOW_ENGLISH === 'every' || (SHOW_ENGLISH === 'first' && !seen.has(p.who.name));
		seen.add(p.who.name);
		return { ...p, small };
	});
}
