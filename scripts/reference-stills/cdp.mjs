// Minimal Chrome driver over the debugging port. No packages.
import { spawn } from 'node:child_process';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export async function open({ port = 9391, profile, gpu = true, w = 1920, h = 1080 }) {
	const args = ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--hide-scrollbars', '--mute-audio',
		'--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
		...(gpu ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), 'about:blank'];
	const proc = spawn(CHROME, args, { stdio: 'ignore' });
	let tabs;
	for (let i = 0; i < 40; i++) { await sleep(250); try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch {} }
	const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
	await new Promise((r) => (ws.onopen = r));
	let id = 0; const wait = new Map(); const logs = [];
	ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') logs.push(d.params.exceptionDetails?.exception?.description?.slice(0, 300)); };
	const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
	await send('Runtime.enable'); await send('Page.enable');
	await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
	const ev = async (expression, timeout = 600000) => {
		const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, timeout });
		if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
		return r.result?.result?.value;
	};
	return { send, ev, logs, close: () => { try { ws.close(); } catch {} proc.kill(); } };
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
