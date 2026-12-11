/**
 * Who lives where in the contiguous United States, for the Population layer: one falling figure for
 * every 120,000 people, coloured by race and Hispanic origin the way the Census dot maps colour them.
 *
 * Numbers: each metro's mix is rounded from the 2020 Census (redistricting data, metropolitan
 * statistical areas; Hispanic of any race, the others non-Hispanic), and its size is rounded from
 * the Census Bureau's Vintage 2024 estimates. The rural regions fill out each part of the country to
 * its total. Middle Eastern and North African is not yet a Census race; its figures here follow the
 * American Community Survey's ancestry counts (Dearborn and Detroit above all). Minneapolis's large
 * Somali community is counted as Black, as the Census counts it. Rounded throughout: a reader's
 * picture of the country, not a table to cite.
 */

export type Race = 'white' | 'hispanic' | 'black' | 'eastasian' | 'southasian' | 'native' | 'mena' | 'other';

/**
 * Each group's figure wears its skin (Heewon, 2026-12-11: "white-yellow for east asian and white-pink for
 * european, then black, indian, hispanic etc. make the differences visible"): a head in a typical skin tone
 * for the group. A crowd's picture, not a claim about any person; every group spans many shades.
 */
export const RACES: { id: Race; en: string; color: string }[] = [
	{ id: 'white', en: 'White (European)', color: '#f7d3c6' },
	{ id: 'hispanic', en: 'Hispanic or Latino', color: '#c8915c' },
	{ id: 'black', en: 'Black', color: '#5b3824' },
	{ id: 'eastasian', en: 'East and Southeast Asian', color: '#f3dca8' },
	{ id: 'southasian', en: 'South Asian', color: '#a56b42' },
	{ id: 'native', en: 'Native American', color: '#a8643c' },
	{ id: 'mena', en: 'Middle Eastern, North African', color: '#d6a676' },
	{ id: 'other', en: 'Two or more, other', color: '#e2b98f' }
];

/** National shares, Vintage 2024 estimates, rounded (Hispanic of any race; the rest non-Hispanic); Asian split by ACS detailed groups, about a quarter South Asian. */
export const NATIONAL: Record<Race, number> = { white: 57.5, hispanic: 20, black: 12, eastasian: 4.6, southasian: 1.6, native: 0.7, mena: 1, other: 2.6 };
export const US_POPULATION = 340_100_000;
export const PEOPLE_PER_US_FIGURE = 40_000;

/**
 * The share of each metro's Asian residents who are South Asian (Indian, Pakistani, Bangladeshi, Nepali, Sri
 * Lankan), rounded from the American Community Survey's detailed groups; elsewhere about a quarter. ESTIMATE.
 */
export const SOUTH_ASIAN: Record<string, number> = {
	'New York': 0.34, 'Los Angeles': 0.12, Chicago: 0.42, 'Dallas–Fort Worth': 0.48, Houston: 0.38, Atlanta: 0.42, Washington: 0.4, Philadelphia: 0.42,
	Miami: 0.3, Phoenix: 0.38, Boston: 0.32, 'Riverside–San Bernardino': 0.16, 'San Francisco–Oakland': 0.2, Detroit: 0.5, Seattle: 0.3,
	'Minneapolis–St Paul': 0.28, Tampa: 0.38, 'San Diego': 0.1, Denver: 0.22, Orlando: 0.36, Charlotte: 0.52, Baltimore: 0.36, 'San Antonio': 0.32,
	'St Louis': 0.42, Austin: 0.42, Sacramento: 0.3, 'Las Vegas': 0.12, Columbus: 0.48, Indianapolis: 0.46, 'Raleigh–Durham': 0.5, 'San Jose': 0.36,
	'Hartford–New Haven': 0.42, Pittsburgh: 0.42, Cincinnati: 0.44, 'Kansas City': 0.4, Cleveland: 0.42, Nashville: 0.4, Jacksonville: 0.38, Richmond: 0.44,
	'Fresno and the Central Valley': 0.36
};

/** The party's shirt. */
export const PARTY = { r: { en: 'Republican (Trump)', color: '#d4302f' }, d: { en: 'Democratic (Harris)', color: '#2e62d1' } };

/**
 * Each group's two-party Republican share among 2024 voters nationally (Pew Research Center's validated-voter
 * study, June 2025, rounded; Native American, Middle Eastern and the rest are rougher). A county's own result
 * then shifts every group by one amount, on the log-odds scale, until the mix of groups gives the county's
 * real two-party result. ESTIMATE: who a figure votes for is drawn from that, not known.
 */
export const GOP_SHARE: Record<Race, number> = { white: 0.56, hispanic: 0.485, black: 0.15, eastasian: 0.41, southasian: 0.38, native: 0.55, mena: 0.48, other: 0.45 };

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
/**
 * The Republican chance for each group in a place, given the place's mix (shares by group summing to about 1)
 * and its two-party Republican share.
 */
export function partyOdds(mix: Partial<Record<Race, number>>, gop: number): Record<Race, number> {
	const target = Math.min(0.97, Math.max(0.03, gop));
	const races = Object.keys(GOP_SHARE) as Race[];
	const sum = races.reduce((a, r) => a + (mix[r] ?? 0), 0) || 1;
	const at = (dx: number) => races.reduce((a, r) => a + ((mix[r] ?? 0) / sum) * sigmoid(logit(GOP_SHARE[r]) + dx), 0);
	let lo = -8;
	let hi = 8;
	for (let k = 0; k < 40; k++) {
		const mid = (lo + hi) / 2;
		if (at(mid) < target) lo = mid;
		else hi = mid;
	}
	const dx = (lo + hi) / 2;
	return Object.fromEntries(races.map((r) => [r, sigmoid(logit(GOP_SHARE[r]) + dx)])) as Record<Race, number>;
}

/** A row's groups as shares, the Asian column split by its metro's South Asian share. */
export function rowMix(row: Row): Record<Race, number> {
	const [name, , , , , white, hispanic, black, asian, native, mena] = row;
	const sa = SOUTH_ASIAN[name] ?? 0.25;
	const other = Math.max(0, 100 - (white + hispanic + black + asian + native + mena));
	return { white: white / 100, hispanic: hispanic / 100, black: black / 100, eastasian: (asian * (1 - sa)) / 100, southasian: (asian * sa) / 100, native: native / 100, mena: mena / 100, other: other / 100 };
}

/** [name, lon, lat, millions, spread km, white, hispanic, black, asian, native, mena] (percent; other is the rest) */
export type Row = [string, number, number, number, number, number, number, number, number, number, number];

export const PLACES: Row[] = [
	['New York', -73.95, 40.72, 19.9, 55, 45, 25, 15, 12, 0.2, 0.8],
	['Los Angeles', -118.2, 34.0, 12.9, 50, 25, 45, 6, 17, 0.2, 1.5],
	['Chicago', -87.75, 41.85, 9.3, 45, 50, 23, 16, 7, 0.1, 1],
	['Dallas–Fort Worth', -96.95, 32.8, 8.3, 55, 42, 30, 16, 8, 0.4, 0.6],
	['Houston', -95.4, 29.8, 7.8, 50, 32, 39, 17, 9, 0.2, 0.8],
	['Atlanta', -84.4, 33.75, 6.4, 50, 43, 11, 34, 7, 0.2, 0.5],
	['Washington', -77.1, 38.9, 6.3, 40, 42, 17, 25, 11, 0.2, 1.5],
	['Philadelphia', -75.2, 39.95, 6.3, 40, 59, 10, 20, 7, 0.1, 0.6],
	['Miami', -80.25, 26.0, 6.2, 35, 28, 48, 20, 3, 0.1, 0.3],
	['Phoenix', -112.05, 33.5, 5.2, 45, 52, 32, 6, 4, 2, 0.6],
	['Boston', -71.1, 42.35, 5.0, 40, 66, 12, 7, 9, 0.1, 1],
	['Riverside–San Bernardino', -117.3, 34.0, 4.7, 50, 30, 53, 7, 7, 0.4, 0.5],
	['San Francisco–Oakland', -122.3, 37.8, 4.6, 30, 37, 22, 7, 28, 0.2, 1],
	['Detroit', -83.2, 42.4, 4.4, 40, 63, 5, 22, 4, 0.2, 4.5],
	['Dearborn', -83.18, 42.31, 0.11, 5, 38, 4, 3, 1, 0.1, 53],
	['Seattle', -122.3, 47.55, 4.1, 45, 60, 11, 6, 16, 0.6, 0.6],
	['Minneapolis–St Paul', -93.25, 44.97, 3.7, 40, 72, 6, 10, 7, 0.5, 0.5],
	['Tampa', -82.5, 27.95, 3.4, 35, 62, 21, 11, 3, 0.2, 0.4],
	['San Diego', -117.1, 32.8, 3.3, 35, 43, 35, 5, 12, 0.3, 1],
	['Denver', -104.95, 39.7, 3.0, 35, 63, 24, 5, 4, 0.5, 0.4],
	['Orlando', -81.35, 28.5, 2.9, 35, 44, 33, 16, 4, 0.2, 0.4],
	['Charlotte', -80.85, 35.2, 2.9, 40, 59, 11, 23, 4, 0.3, 0.3],
	['Baltimore', -76.6, 39.3, 2.8, 30, 55, 7, 29, 6, 0.2, 0.4],
	['San Antonio', -98.5, 29.45, 2.8, 35, 31, 56, 7, 3, 0.3, 0.2],
	['St Louis', -90.3, 38.65, 2.8, 40, 71, 3, 18, 3, 0.2, 0.5],
	['Austin', -97.75, 30.3, 2.5, 35, 49, 32, 7, 8, 0.3, 0.4],
	['Portland', -122.65, 45.52, 2.5, 40, 71, 13, 3, 7, 0.8, 0.4],
	['Sacramento', -121.4, 38.6, 2.4, 40, 50, 22, 7, 15, 0.5, 0.5],
	['Las Vegas', -115.15, 36.15, 2.4, 25, 37, 33, 13, 11, 0.4, 0.5],
	['Pittsburgh', -79.95, 40.45, 2.4, 40, 83, 2, 8, 3, 0.1, 0.3],
	['Cincinnati', -84.5, 39.15, 2.3, 35, 77, 4, 12, 3, 0.1, 0.4],
	['Kansas City', -94.6, 39.08, 2.2, 40, 70, 10, 12, 3, 0.5, 0.3],
	['Columbus', -82.98, 39.97, 2.2, 35, 70, 5, 16, 5, 0.1, 0.8],
	['Indianapolis', -86.15, 39.78, 2.2, 40, 70, 8, 15, 4, 0.1, 0.3],
	['Nashville', -86.75, 36.15, 2.1, 45, 69, 9, 14, 3, 0.2, 0.8],
	['Cleveland', -81.7, 41.45, 2.1, 35, 70, 6, 19, 3, 0.1, 0.6],
	['Raleigh–Durham', -78.8, 35.9, 2.2, 45, 58, 11, 22, 6, 0.3, 0.4],
	['Jacksonville', -81.65, 30.3, 1.8, 35, 60, 10, 21, 4, 0.2, 0.6],
	['Salt Lake City', -111.9, 40.7, 1.3, 35, 70, 19, 2, 4, 0.7, 0.4],
	['Milwaukee', -88.0, 43.05, 1.6, 30, 64, 11, 16, 4, 0.4, 0.5],
	['Oklahoma City', -97.5, 35.47, 1.5, 40, 61, 14, 9, 3, 4, 0.3],
	['Tulsa', -95.95, 36.15, 1.1, 40, 62, 10, 7, 2, 7, 0.2],
	['Memphis', -89.95, 35.12, 1.3, 35, 43, 6, 47, 2, 0.1, 0.3],
	['New Orleans', -90.1, 29.95, 1.3, 35, 48, 9, 34, 3, 0.2, 0.4],
	['Birmingham', -86.8, 33.5, 1.2, 40, 63, 4, 29, 1, 0.2, 0.2],
	['Jackson', -90.2, 32.3, 0.6, 40, 47, 2, 49, 1, 0.1, 0.1],
	['Richmond', -77.45, 37.55, 1.4, 40, 56, 7, 29, 4, 0.3, 0.3],
	['Louisville', -85.75, 38.25, 1.4, 40, 74, 5, 15, 2, 0.1, 0.3],
	['Buffalo', -78.85, 42.9, 1.2, 30, 75, 6, 12, 4, 0.5, 0.6],
	['Hartford–New Haven', -72.8, 41.5, 2.0, 45, 63, 18, 12, 5, 0.1, 0.4],
	['Providence', -71.4, 41.82, 1.7, 35, 72, 14, 5, 3, 0.4, 0.6],
	['San Jose', -121.9, 37.33, 2.0, 25, 28, 25, 2, 39, 0.2, 0.8],
	['Fresno and the Central Valley', -119.8, 36.8, 3.0, 120, 30, 53, 4, 9, 0.6, 0.5],
	['El Paso', -106.4, 31.8, 0.87, 25, 12, 82, 3, 1, 0.3, 0.1],
	['Rio Grande Valley', -98.0, 26.2, 1.4, 60, 6, 92, 0.4, 1, 0.1, 0.1],
	['Albuquerque', -106.6, 35.1, 0.93, 35, 37, 49, 2, 2, 6, 0.2],
	['Tucson', -110.95, 32.25, 1.1, 35, 50, 39, 3, 3, 2.6, 0.4],
	['West Texas and the Permian', -102.3, 31.9, 0.9, 120, 40, 55, 3, 1, 0.3, 0.1],
	['Navajo Nation', -109.8, 36.2, 0.2, 120, 3, 2, 0.2, 0.2, 94, 0],
	['Pine Ridge and the Lakota reservations', -101.8, 43.3, 0.08, 110, 10, 2, 0, 0, 87, 0],
	['Montana reservations', -108.5, 47.3, 0.07, 200, 8, 1, 0, 0, 90, 0]
];

/** The countryside: what the metros leave out, by part of the country. */
export const RURAL: Row[] = [
	['Northeast countryside', -75.5, 42.6, 9, 260, 88, 4, 3, 1.5, 0.3, 0.3],
	['New England countryside', -71.5, 44.0, 3, 150, 91, 3, 1.5, 1.5, 0.5, 0.2],
	['Appalachia', -81.5, 37.8, 10, 280, 90, 2, 4, 0.6, 0.2, 0.1],
	['The Black Belt and the Deep South', -87.5, 32.4, 12, 380, 55, 5, 37, 1, 0.5, 0.1],
	['The Carolinas and Virginia countryside', -79.5, 35.8, 9, 260, 64, 8, 23, 1.5, 1, 0.2],
	['Florida beyond the cities', -82.0, 28.6, 6, 220, 64, 19, 13, 2, 0.3, 0.3],
	['Midwest farm country', -90.0, 41.5, 22, 500, 85, 6, 4, 1.5, 0.3, 0.3],
	['Upper Midwest and the North Woods', -91.5, 45.5, 6, 320, 88, 3, 2, 2, 2.5, 0.2],
	['Great Plains', -99.5, 40.5, 7, 430, 80, 12, 2, 1.5, 2.5, 0.2],
	['Texas countryside', -98.0, 31.5, 9, 360, 50, 37, 10, 1.5, 0.4, 0.2],
	['Mountain West', -110.5, 42.0, 7, 460, 78, 14, 1, 1.5, 3, 0.2],
	['The Southwest countryside', -110.0, 34.0, 4, 330, 45, 40, 2, 1.5, 10, 0.2],
	['California countryside', -120.5, 37.5, 6, 330, 44, 42, 3, 6, 1, 0.5],
	['Pacific Northwest countryside', -121.5, 45.8, 5, 300, 77, 13, 1.5, 3, 2, 0.3],
	['Lower Mississippi and Arkansas', -91.5, 33.8, 6, 260, 62, 6, 28, 1, 0.5, 0.1],
	['Kentucky and Tennessee countryside', -86.0, 36.6, 6, 280, 84, 4, 8, 1, 0.3, 0.2]
];

/**
 * A county's groups as shares, from the Census county estimates (white, Hispanic, Black, Asian, Native, other),
 * the Asian share split East / South by the nearest metro's South Asian share (lon, lat of the county).
 */
export function countyMix(m: readonly number[], lon: number, lat: number): Record<Race, number> {
	let sa = 0.25;
	let best = 1.6;
	for (const row of PLACES) {
		const d = Math.hypot((row[1] - lon) * Math.cos((lat * Math.PI) / 180), row[2] - lat);
		if (d < best && SOUTH_ASIAN[row[0]] != null) (best = d), (sa = SOUTH_ASIAN[row[0]]);
	}
	const [white, hispanic, black, asian, native, other] = m.map((x) => x / 100);
	return { white, hispanic, black, eastasian: asian * (1 - sa), southasian: asian * sa, native, mena: 0, other };
}
