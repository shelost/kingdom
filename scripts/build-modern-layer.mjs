#!/usr/bin/env node
/**
 * Today's map over the old one (src/lib/data/modern-map.json): the map's Modern toggle draws these
 * thin and grey over the chronicle's borders, so a reader sees where Sabi is in today's Buyeo county,
 * that Goguryeo's capitals lie in China, where the line across the peninsula runs now.
 *
 * - borders: Natural Earth 1:10m country borders (world-atlas, already a dependency), the land
 *   borders only (no coasts), clipped to the map's window, lon/lat, a point every ~3 km.
 * - countries and cities: by hand, with their names in English and Korean.
 *
 *   node scripts/build-modern-layer.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { mesh } from 'topojson-client';

const LON = [108, 148];
const LAT = [26, 54];
/** Keep a point only this far (degrees) from the last one kept. */
const STEP = 0.03;

const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-10m.json', 'utf8'));
/* a border is an arc between two different countries; coasts belong to one */
const borders = mesh(topo, topo.objects.countries, (a, b) => a !== b);
const inside = ([lon, lat]) => lon >= LON[0] && lon <= LON[1] && lat >= LAT[0] && lat <= LAT[1];
const lines = [];
for (const line of borders.coordinates) {
	let run = [];
	const flush = () => {
		if (run.length > 1) lines.push(run);
		run = [];
	};
	for (const p of line) {
		if (!inside(p)) {
			flush();
			continue;
		}
		const last = run[run.length - 1];
		if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= STEP) run.push([+p[0].toFixed(3), +p[1].toFixed(3)]);
	}
	const end = line[line.length - 1];
	if (inside(end) && run.length) {
		const last = run[run.length - 1];
		if (last[0] !== +end[0].toFixed(3) || last[1] !== +end[1].toFixed(3)) run.push([+end[0].toFixed(3), +end[1].toFixed(3)]);
	}
	flush();
}

/** rank 1: a capital or a great city; 2: a city; 3: a town that matters to the chronicle. */
const cities = [
	['seoul', 'Seoul', '서울', 126.978, 37.566, 1],
	['pyongyang', 'Pyongyang', '평양', 125.754, 39.039, 1],
	['busan', 'Busan', '부산', 129.075, 35.18, 1],
	['tokyo', 'Tokyo', '도쿄', 139.69, 35.69, 1],
	['beijing', 'Beijing', '베이징', 116.4, 39.9, 1],
	['vladivostok', 'Vladivostok', '블라디보스토크', 131.89, 43.12, 2],
	['incheon', 'Incheon', '인천', 126.705, 37.456, 2],
	['daegu', 'Daegu', '대구', 128.601, 35.871, 2],
	['daejeon', 'Daejeon', '대전', 127.385, 36.351, 2],
	['gwangju', 'Gwangju', '광주', 126.853, 35.16, 2],
	['ulsan', 'Ulsan', '울산', 129.311, 35.538, 2],
	['jeonju', 'Jeonju', '전주', 127.148, 35.824, 2],
	['gangneung', 'Gangneung', '강릉', 128.876, 37.752, 2],
	['jeju', 'Jeju', '제주', 126.531, 33.5, 2],
	['kaesong', 'Kaesong', '개성', 126.554, 37.971, 2],
	['wonsan', 'Wonsan', '원산', 127.443, 39.153, 2],
	['hamhung', 'Hamhung', '함흥', 127.536, 39.918, 2],
	['chongjin', 'Chongjin', '청진', 129.775, 41.796, 2],
	['sinuiju', 'Sinuiju', '신의주', 124.398, 40.1, 2],
	['shenyang', 'Shenyang', '선양', 123.43, 41.8, 1],
	['dalian', 'Dalian', '다롄', 121.61, 38.91, 2],
	['dandong', 'Dandong', '단둥', 124.38, 40.13, 2],
	['changchun', 'Changchun', '창춘', 125.32, 43.82, 2],
	['jilin', 'Jilin', '지린', 126.55, 43.84, 2],
	['harbin', 'Harbin', '하얼빈', 126.63, 45.75, 2],
	['yanji', 'Yanji', '옌지', 129.51, 42.89, 2],
	['qingdao', 'Qingdao', '칭다오', 120.38, 36.07, 2],
	['yantai', 'Yantai', '옌타이', 121.45, 37.46, 2],
	['fukuoka', 'Fukuoka', '후쿠오카', 130.4, 33.59, 2],
	['osaka', 'Osaka', '오사카', 135.5, 34.69, 2],
	['hiroshima', 'Hiroshima', '히로시마', 132.46, 34.39, 2],
	['niigata', 'Niigata', '니가타', 139.04, 37.92, 2],
	['gyeongju', 'Gyeongju', '경주', 129.225, 35.856, 3],
	['buyeo', 'Buyeo', '부여', 126.91, 36.276, 3],
	['gongju', 'Gongju', '공주', 127.12, 36.456, 3],
	['gimhae', 'Gimhae', '김해', 128.881, 35.229, 3],
	['goryeong', 'Goryeong', '고령', 128.263, 35.726, 3],
	['jian', 'Ji’an', '지안', 126.19, 41.12, 3],
	['huanren', 'Huanren', '환런', 125.36, 41.27, 3],
	['liaoyang', 'Liaoyang', '랴오양', 123.17, 41.27, 3],
	['nara', 'Nara', '나라', 135.8, 34.69, 3],
	['izuhara', 'Tsushima', '쓰시마', 129.29, 34.2, 3]
].map(([id, en, ko, lon, lat, rank]) => ({ id, en, ko, at: [lon, lat], rank }));

const countries = [
	['kr', 'South Korea', '대한민국', 127.9, 36.6],
	['kp', 'North Korea', '조선민주주의인민공화국', 127.0, 40.4],
	['cn', 'China', '중국', 120.6, 42.9],
	['jp', 'Japan', '일본', 133.6, 35.2],
	['ru', 'Russia', '러시아', 133.6, 45.6],
	['mn', 'Mongolia', '몽골', 112.0, 46.2]
].map(([id, en, ko, lon, lat]) => ({ id, en, ko, at: [lon, lat] }));

const out = { source: 'Natural Earth 1:10m (world-atlas countries-10m); cities by hand', borders: lines, countries, cities };
writeFileSync('src/lib/data/modern-map.json', JSON.stringify(out));
console.log(`${lines.length} border lines, ${lines.reduce((s, l) => s + l.length, 0)} points, ${cities.length} cities`);
