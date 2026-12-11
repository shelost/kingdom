/**
 * Small marks for the companies on /map/america: each a simplified sign of the logo, drawn in a
 * 24 × 24 box, as a map's symbol for the place. Not the trademarks' artwork; the names are their owners'.
 */

const T = (s: string, fill: string, size = 9, weight = 800, family = 'Arial, Helvetica, sans-serif') =>
	`<text x="12" y="12.5" text-anchor="middle" dominant-baseline="middle" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}">${s}</text>`;

export const LOGOS: Record<string, { bg: string; svg: string }> = {
	apple: {
		bg: '#f5f5f7',
		svg: `<path fill="#1d1d1f" d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.9-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.2.8 1.1 1.7 2.3 2.9 2.3 1.1 0 1.6-.7 3-.7s1.8.7 3 .7c1.2 0 2-1.1 2.8-2.2.9-1.3 1.2-2.5 1.2-2.6 0 0-2.4-.9-2.4-3.8zM14.2 5.9c.6-.8 1.1-1.8.9-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.8 1 .1 2.1-.5 2.8-1.3z"/>`
	},
	microsoft: {
		bg: '#ffffff',
		svg: `<rect x="3" y="3" width="8.5" height="8.5" fill="#f25022"/><rect x="12.5" y="3" width="8.5" height="8.5" fill="#7fba00"/><rect x="3" y="12.5" width="8.5" height="8.5" fill="#00a4ef"/><rect x="12.5" y="12.5" width="8.5" height="8.5" fill="#ffb900"/>`
	},
	google: {
		bg: '#ffffff',
		svg: `<g fill="none" stroke-width="3.6"><path stroke="#ea4335" d="M17.6 6.6A7.6 7.6 0 0 0 5.3 8.3"/><path stroke="#fbbc05" d="M5.3 8.3a7.6 7.6 0 0 0 0 7.4"/><path stroke="#34a853" d="M5.3 15.7a7.6 7.6 0 0 0 12.6 1.4"/><path stroke="#4285f4" d="M17.9 17.1A7.6 7.6 0 0 0 19.6 12H12"/></g>`
	},
	amazon: {
		bg: '#232f3e',
		svg: `${T('a', '#ffffff', 15, 700)}<path d="M5 16.5q7 4 14 0" stroke="#ff9900" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M17.2 15.3l2.2 1-1 2.1" stroke="#ff9900" stroke-width="1.5" fill="none" stroke-linecap="round"/>`
	},
	meta: {
		bg: '#ffffff',
		svg: `<path d="M3.5 15.5c0-4 2-7.5 4.3-7.5 3 0 5.2 8 8.4 8 1.7 0 2.6-1.6 2.6-3.5 0-3-1.6-4.6-3-4.6-2.6 0-4.8 8.1-8 8.1-2.2 0-4.3-.5-4.3-.5" fill="none" stroke="#0668e1" stroke-width="2.2" stroke-linecap="round"/>`
	},
	nvidia: {
		bg: '#76b900',
		svg: `<path d="M4 12c3-4.5 9-5.5 14-1.8-4.5-2-9-.8-11 1.8 2.3 2.6 6.8 3.5 11 1.4C13 17 7 16.4 4 12z" fill="#ffffff"/><circle cx="12" cy="12" r="2" fill="#76b900"/>`
	},
	intel: { bg: '#0068b5', svg: T('intel', '#ffffff', 8, 700) },
	hp: { bg: '#0096d6', svg: `<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.4"/>${T('hp', '#ffffff', 10, 700)}` },
	netflix: { bg: '#000000', svg: `<path d="M7 3h3.2l3.6 10.5V3H17v18h-3.2L10.2 10.5V21H7z" fill="#e50914"/>` },
	salesforce: { bg: '#00a1e0', svg: `<path d="M8 17a4 4 0 0 1-.4-8A4.5 4.5 0 0 1 15.5 8a3.6 3.6 0 0 1 1.8 7 3.4 3.4 0 0 1-3.9 2 3 3 0 0 1-5.4 0z" fill="#fff"/>` },
	chevron: { bg: '#ffffff', svg: `<path d="M4 5l8 4 8-4v5l-8 4-8-4z" fill="#0054a4"/><path d="M4 12l8 4 8-4v5l-8 4-8-4z" fill="#e31937"/>` },
	starbucks: { bg: '#00704a', svg: `<circle cx="12" cy="12" r="8.6" fill="none" stroke="#fff" stroke-width="1.3"/><circle cx="12" cy="11" r="3" fill="#fff"/><path d="M8 18c1-3 7-3 8 0" stroke="#fff" stroke-width="1.4" fill="none"/>` },
	costco: { bg: '#ffffff', svg: `${T('COST', '#e31837', 6.2, 900).replace('y="12.5"', 'y="9.8"')}${T('CO', '#005daa', 6.2, 900).replace('y="12.5"', 'y="16"')}` },
	boeing: { bg: '#0033a1', svg: `<circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M4 13c5-1 11-3 16-6" stroke="#fff" stroke-width="1.6" fill="none"/>` },
	nike: { bg: '#111111', svg: `<path d="M2.5 15.5c1-2.5 3-3 4.5-2 4 1.8 9.5-1 14.5-4.5-4 4.8-9.4 9-13.2 8.8-3 0-5.3-.5-5.8-2.3z" fill="#fff"/>` },
	disney: {
		bg: '#113ccf',
		svg: `<path d="M5 20v-6l1.5-1V9l1.2-2 1.2 2v2.5L12 7l3.1 4.5V9l1.2-2 1.2 2v4l1.5 1v6z" fill="#fff"/><path d="M3 7c4-4 14-4 18 1" stroke="#fff" stroke-width=".9" fill="none"/>`
	},
	warner: { bg: '#004db4', svg: `<path d="M4 3h16v8c0 5-4 8-8 10-4-2-8-5-8-10z" fill="#e8c04a"/>${T('WB', '#004db4', 8.5, 900)}` },
	paramount: { bg: '#0064ff', svg: `<path d="M3 18l6-8 3 3 3-5 6 10z" fill="#fff"/><g fill="#fff">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = Math.PI * (0.95 + (i / 6) * 1.1); return `<circle cx="${(12 + Math.cos(a) * 9).toFixed(1)}" cy="${(13 + Math.sin(a) * 9).toFixed(1)}" r=".9"/>`; }).join('')}</g>` },
	tesla: { bg: '#e31937', svg: `<path d="M3.5 5.5c5-2 12-2 17 0l-.8 1.6c-1.7-.6-3.5-1-5-1.1L12 21 9.3 6c-1.6.1-3.3.5-5 1.1z" fill="#fff"/>` },
	spacex: { bg: '#000000', svg: `<path d="M4 6h3.2L12 11.5 16.8 6H20l-6.4 7L20 20h-3.2L12 14.4 7.2 20H4l6.4-7z" fill="#fff"/><path d="M3 17.5c6-6 12-9 18-10" stroke="#fff" stroke-width="1" fill="none"/>` },
	oracle: { bg: '#c74634', svg: `<rect x="3" y="7.5" width="18" height="9" rx="4.5" fill="none" stroke="#fff" stroke-width="2.4"/>` },
	dell: { bg: '#007db8', svg: `<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.2"/>${T('DELL', '#ffffff', 6.5, 900)}` },
	exxon: { bg: '#ffffff', svg: T('E✕', '#ed1b2d', 10, 900) },
	att: { bg: '#00a8e0', svg: `<circle cx="12" cy="12" r="8.5" fill="#fff"/><g stroke="#00a8e0" stroke-width="1.3"><path d="M4 9h16M3.6 12h16.8M4 15h16"/></g>` },
	walmart: {
		bg: '#0071ce',
		svg: `<g fill="#ffc220">${[0, 60, 120, 180, 240, 300].map((r) => `<rect x="11" y="3.5" width="2" height="6" rx="1" transform="rotate(${r} 12 12)"/>`).join('')}</g>`
	},
	berkshire: { bg: '#1f3a5f', svg: T('BRK', '#f2d58a', 7.5, 800, 'Georgia, serif') },
	deere: { bg: '#367c2b', svg: `<path d="M5 15c2-4 5-6 8-6l2-3 1 2 3-1-2 3c0 3-3 6-7 6l-3 3z" fill="#ffde00"/>` },
	mcdonalds: { bg: '#da291c', svg: `<path d="M4 20V11c0-4 1.6-6.5 3.5-6.5S11 7 12 12c1-5 2.6-7.5 4.5-7.5S20 7 20 11v9h-2.5v-9c0-2.6-.4-4-1-4-1 0-2.3 3.5-3 13h-3c-.7-9.5-2-13-3-13-.6 0-1 1.4-1 4v9z" fill="#ffc72c"/>` },
	target: { bg: '#ffffff', svg: `<circle cx="12" cy="12" r="9" fill="#cc0000"/><circle cx="12" cy="12" r="6" fill="#fff"/><circle cx="12" cy="12" r="3.2" fill="#cc0000"/>` },
	anheuser: { bg: '#c8102e', svg: T('A', '#ffffff', 15, 900, 'Georgia, serif') },
	harley: { bg: '#f26f21', svg: `<path d="M3 5h18v6c0 5-5 8-9 9-4-1-9-4-9-9z" fill="#111"/>${T('H-D', '#ffffff', 7.5, 900)}` },
	kfc: {
		bg: '#a3080c',
		svg: `<path d="M6 8h12l-1.5 13h-9z" fill="#fff"/><g fill="#a3080c"><rect x="8.6" y="8" width="1.6" height="13"/><rect x="11.2" y="8" width="1.6" height="13"/><rect x="13.8" y="8" width="1.6" height="13"/></g><circle cx="12" cy="5" r="3" fill="#fff"/><path d="M10 4.2h4" stroke="#111" stroke-width=".8"/>`
	},
	fedex: { bg: '#ffffff', svg: `${T('Fed', '#4d148c', 7.5, 900).replace('x="12"', 'x="8.6"')}${T('Ex', '#ff6600', 7.5, 900).replace('x="12"', 'x="17.4"')}` },
	ford: { bg: '#ffffff', svg: `<ellipse cx="12" cy="12" rx="10" ry="6.5" fill="#003478"/>${T('Ford', '#ffffff', 7, 700, 'Georgia, serif')}` },
	gm: { bg: '#0170ce', svg: `<rect x="5" y="5" width="14" height="14" rx="3" fill="#fff"/>${T('gm', '#0170ce', 8, 800)}` },
	pg: { bg: '#003da5', svg: `<circle cx="12" cy="12" r="9" fill="#fff"/>${T('P&amp;G', '#003da5', 7, 900)}` },
	cocacola: { bg: '#f40009', svg: `${T('Coke', '#ffffff', 8.5, 700, 'Brush Script MT, cursive')}<path d="M3 17c6-3 12 2 18-1" stroke="#fff" stroke-width="1" fill="none"/>` },
	delta: { bg: '#ffffff', svg: `<path d="M12 4l9 15-9-4-9 4z" fill="#c01933"/><path d="M12 4l9 15-9-4z" fill="#8b0d1f"/>` },
	homedepot: { bg: '#f96302', svg: `<rect x="4" y="4" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.2"/>${T('THD', '#ffffff', 7, 900)}` },
	ups: { bg: '#351c15', svg: `<path d="M5 4c5-1.5 9-1.5 14 0v9c0 4-4 6.5-7 7.5-3-1-7-3.5-7-7.5z" fill="#ffb500"/>${T('ups', '#351c15', 7.5, 900)}` },
	bofa: { bg: '#012169', svg: `<g fill="none" stroke-width="1.8"><path d="M3 9c5-3 13-3 18 0" stroke="#fff"/><path d="M3 13c5-3 13-3 18 0" stroke="#e31837"/><path d="M3 17c5-3 13-3 18 0" stroke="#fff"/></g>` },
	hershey: { bg: '#3a1e12', svg: `<path d="M12 3c-.6 2-2 3.5-4 6-2 2.6-3 5-3 7 0 2.6 3 4 7 4s7-1.4 7-4c0-2-1-4.4-3-7-2-2.5-3.4-4-4-6z" fill="#c9cdd2"/><path d="M12 3c.4 2 1.5 3 2 4" stroke="#fff" stroke-width=".8" fill="none"/>` },
	jpmorgan: { bg: '#ffffff', svg: `<g fill="#117aca"><path d="M9 3h9l-4 4H9z"/><path d="M21 9v9l-4-4V9z"/><path d="M15 21H6l4-4h5z"/><path d="M3 15V6l4 4v5z"/></g>` },
	goldman: { bg: '#7399c6', svg: `<rect x="3.5" y="3.5" width="17" height="17" fill="none" stroke="#fff" stroke-width="1"/>${T('GS', '#ffffff', 9, 500, 'Georgia, serif')}` },
	ibm: { bg: '#0f62fe', svg: `${T('IBM', '#ffffff', 9, 900)}<g stroke="#0f62fe" stroke-width=".7">${[9, 10.6, 12.2, 13.8, 15.4].map((y) => `<path d="M4 ${y}h16"/>`).join('')}</g>` },
	pepsi: { bg: '#ffffff', svg: `<circle cx="12" cy="12" r="9" fill="#004b93"/><path d="M3 12a9 9 0 0 1 18 0c-5-3-12 2-18 0z" fill="#c9002b"/><path d="M3 12c6 2 13-3 18 0-5 1-12 4-18 0z" fill="#fff"/>` },
	pfizer: { bg: '#0000c9', svg: T('Pfizer', '#ffffff', 6.5, 700) },
	jnj: { bg: '#ffffff', svg: T('J&amp;J', '#d51900', 9, 700, 'Brush Script MT, cursive') },
	ge: { bg: '#3b73b9', svg: `<circle cx="12" cy="12" r="9" fill="#fff"/><circle cx="12" cy="12" r="7.6" fill="#3b73b9"/>${T('GE', '#ffffff', 8.5, 700, 'Brush Script MT, cursive')}` }
};

export const logoSvg = (key: string) => {
	const l = LOGOS[key];
	return l ? `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect width="24" height="24" rx="5" fill="${l.bg}"/>${l.svg}</svg>` : '';
};
