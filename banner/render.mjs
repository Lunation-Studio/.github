// Draws the banner of the organization page, light and dark:
//   node banner/render.mjs <folder> [YYYY-MM-DD]
// Without a day it draws today's. It needs Chrome (CHROME says where it is) and nothing from npm.

import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lunarOf, noon, phaseOf, today } from './calendar.mjs';

const WIDTH = 896, HEIGHT = 430;
const THEMES = {
	light: { ink: '#1f1e1a', sub: '#5d5a50', paper: '#e3e9e2', cloud: '#86ab97', lit: [253, 252, 249], shade: [172, 193, 179], small: '#fdfcf9', smallShade: '#9db8a8' },
	dark: { ink: '#efe9dd', sub: '#b3ab9c', paper: '#262b26', cloud: '#54705f', lit: [226, 232, 222], litFull: [142, 166, 151], shade: [58, 80, 69], small: '#dfe6da', smallShade: '#3f5247' },
};

const [out, day = today()] = process.argv.slice(2);
if (!out) throw new Error('usage: node banner/render.mjs <folder> [YYYY-MM-DD]');

const file = async (name, type) => `data:${type};base64,${(await readFile(new URL(name, import.meta.url))).toString('base64')}`;
const face = async (family, name, more) => `@font-face{font-family:"${family}";src:url(${await file(`fonts/${name}.woff2`, 'font/woff2')});${more}}`;
const fonts = (await Promise.all([
	face('Newsreader', 'newsreader-400', 'font-weight:400'),
	face('Newsreader', 'newsreader-400-italic', 'font-weight:400;font-style:italic'),
	face('Newsreader', 'newsreader-600', 'font-weight:600'),
	face('Noto Serif SC', 'noto-serif-sc-400', 'font-weight:400'),
])).join('');
const moonMap = await file('moon-map.webp', 'image/webp');
const clouds = await file('cloud-head.webp', 'image/webp');

/** The lit part of a small Moon. */
function litPath(phase) {
	const c = Math.cos(2 * Math.PI * phase);
	const [outer, inner] = phase < 0.5 ? [1, c > 0 ? 0 : 1] : [0, c > 0 ? 1 : 0];
	return `M50 4A46 46 0 0 ${outer} 50 96A${(Math.abs(c) * 46).toFixed(1)} 46 0 0 ${inner} 50 4z`;
}

/** The Moons of this lunar month on an arc, today's larger and ringed. */
function monthRow(t, lunar) {
	return Array.from({ length: lunar.length }, (_, i) => {
		const at = i / (lunar.length - 1), now = i === lunar.day - 1;
		const phase = phaseOf(noon(day) + (i - lunar.day + 1) * 864e5);
		return `<g transform="translate(${28 + at * 840} ${40 - 14 * Math.sin(Math.PI * at)}) scale(${(now ? 15 : 10) / 50}) translate(-50 -50)">`
			+ `<circle cx="50" cy="50" r="46" fill="${t.smallShade}"/><path d="${litPath(phase)}" fill="${t.small}"/>`
			+ `${now ? `<circle cx="50" cy="50" r="62" fill="none" stroke="${t.ink}" stroke-width="5"/>` : ''}</g>`;
	}).join('');
}

// Runs in the page. The map has light and dark ground in red, and the slope in green.
async function drawMoon(canvas, src, phase, lit, shade) {
	const map = new Image();
	map.src = src;
	await map.decode();
	const N = canvas.width = canvas.height = map.width;
	const ctx = canvas.getContext('2d');
	ctx.drawImage(map, 0, 0);
	const image = ctx.getImageData(0, 0, N, N), px = image.data;
	const level = Float32Array.from({ length: N * N }, (_, i) => px[i * 4 + 1]).sort()[N * N / 2];
	const clip = (v) => Math.min(1, Math.max(0, v));
	const side = Math.sin(2 * Math.PI * phase), front = -Math.cos(2 * Math.PI * phase);
	// The same grain every day, so that only the light moves.
	let seed = 3;
	const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
	const grain = () => 0.09 * Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
	for (let i = 0; i < N * N; i++) {
		const x = ((i % N) + 0.5) / N * 2 - 1, y = (Math.floor(i / N) + 0.5) / N * 2 - 1;
		const r = Math.hypot(x, y), g = grain();
		const ground = clip((px[i * 4] / 255 - 0.42) / 0.5);
		const light = (x + (px[i * 4 + 1] - level) / 255 * 1.6) * side + Math.sqrt(Math.max(0, 1 - r * r)) * front;
		let k = clip(light * 5 + 0.12) * (0.62 + 0.38 * ground);
		if (k > 0.04 && k < 0.97) k = clip(k + g);
		for (let c = 0; c < 3; c++) px[i * 4 + c] = shade[c] * (0.94 + 0.06 * ground) * (1 - k) + lit[c] * k;
		px[i * 4 + 3] = clip((1 - r) * N / 2) * 255;
	}
	ctx.putImageData(image, 0, 0);
}

/** The dark page's pale number would drown in a full Moon, so its light goes down toward that day. */
function litOf(t) {
	const full = (1 - Math.cos(2 * Math.PI * phaseOf(noon(day)))) / 2;
	const k = Math.max(0, full - 0.6) / 0.4;
	return t.lit.map((v, i) => Math.round(v + ((t.litFull ?? t.lit)[i] - v) * k));
}

function page(t) {
	const lunar = lunarOf(day), date = new Date(`${day}T00:00:00Z`);
	const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
	return `<!doctype html><meta charset="utf-8"><style>${fonts}
*{margin:0;box-sizing:border-box}
body{background:transparent}
main{position:relative;width:${WIDTH}px;height:${HEIGHT}px;border-radius:18px;overflow:hidden;background:${t.paper};color:${t.ink};font-family:Newsreader,"Noto Serif SC"}
main>*{position:absolute}
.clouds{inset:0 0 auto;height:46%;background:${t.cloud};-webkit-mask:url(${clouds}) 0 0/100% 100%;mask:url(${clouds}) 0 0/100% 100%}
canvas{left:470px;top:-6px;width:400px}
.day{left:484px;width:400px;top:44px;font:600 330px/1 Newsreader;letter-spacing:-14px;text-align:center}
.date{left:40px;top:34px;display:flex;align-items:baseline;gap:20px;font-size:22px}
[lang]{font-family:"Noto Serif SC"}
h1{left:38px;top:182px;font:600 60px/1 Newsreader;letter-spacing:-1px}
.line{left:40px;top:258px;font:italic 400 28px/1 Newsreader}
.line-zh{left:40px;top:300px;font-size:24px;color:${t.sub}}
svg{left:0;bottom:4px}
</style><main><div class="clouds"></div><canvas></canvas>
<b class="day">${date.getUTCDate()}</b>
<div class="date"><span>${month} ${date.getUTCDate()}</span><span lang="zh">${lunar.text}</span></div>
<h1>Lunation Studio</h1><p class="line">For whom does the river moon wait?</p><p class="line-zh" lang="zh">不知江月待何人</p>
<svg width="${WIDTH}" height="64">${monthRow(t, lunar)}</svg></main>
<script>${drawMoon}
const ready = drawMoon(document.querySelector('canvas'), '${moonMap}', ${phaseOf(noon(day))}, ${JSON.stringify(litOf(t))}, ${JSON.stringify(t.shade)})
	.then(() => document.fonts.ready).then(() => [...document.fonts].filter((font) => font.status !== 'loaded').length);
</script>`;
}

/** Chrome, spoken to over a pipe. */
async function openChrome() {
	const home = await mkdtemp(join(tmpdir(), 'banner-'));
	const chrome = spawn(process.env.CHROME ?? 'google-chrome', [
		'--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-pipe', `--user-data-dir=${home}`,
	], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
	const waiting = new Map();
	let broken;
	const fail = (error) => {
		broken ??= error;
		for (const { reject } of waiting.values()) reject(broken);
		waiting.clear();
	};
	const gone = new Promise((resolve) => chrome.on('close', resolve).on('error', resolve));
	chrome.on('error', fail).on('exit', (code) => fail(new Error(`Chrome stopped (${code})`)));
	chrome.stdio[3].on('error', fail);
	let rest = '', last = 0;
	chrome.stdio[4].setEncoding('utf8').on('data', (text) => {
		const messages = (rest + text).split('\0');
		rest = messages.pop();
		for (const { id, result, error } of messages.map((message) => JSON.parse(message))) {
			if (!waiting.has(id)) continue;
			const { resolve, reject } = waiting.get(id);
			waiting.delete(id);
			if (error) reject(new Error(error.message));
			else resolve(result);
		}
	});
	return {
		send: (method, params = {}, sessionId) => new Promise((resolve, reject) => {
			if (broken) return reject(broken);
			waiting.set(++last, { resolve, reject });
			chrome.stdio[3].write(`${JSON.stringify({ id: last, method, params, sessionId })}\0`);
		}),
		async close() {
			chrome.kill();
			await gone;
			await rm(home, { recursive: true, force: true, maxRetries: 5 });
		},
	};
}

const chrome = await openChrome();
try {
	await mkdir(out, { recursive: true });
	for (const [name, theme] of Object.entries(THEMES)) {
		const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank' });
		const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
		const send = (method, params) => chrome.send(method, params, sessionId);
		await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 2, mobile: false });
		await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
		const { frameTree } = await send('Page.getFrameTree');
		await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: page(theme) });
		const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: 'ready', awaitPromise: true, returnByValue: true });
		if (exceptionDetails || result.value !== 0) throw new Error(`the ${name} page didn't load: ${exceptionDetails?.exception?.description ?? `${result.value} fonts are missing`}`);
		const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 88 });
		await writeFile(join(out, `hero-${name}.webp`), Buffer.from(data, 'base64'));
	}
} finally {
	await chrome.close();
}
console.log(`${day}: ${lunarOf(day).text}, phase ${phaseOf(noon(day)).toFixed(3)}`);
