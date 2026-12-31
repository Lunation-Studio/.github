// The date, the Moon and the Chinese calendar of a day, 'YYYY-MM-DD'.

const DAY = 864e5;
const sin = (degrees) => Math.sin(degrees * Math.PI / 180);
const turn = (degrees) => ((degrees % 360) + 360) % 360;
const centuries = (time) => (time / DAY + 2440587.5 - 2451545) / 36525;

/** Today where the studio is. */
export const today = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

/** Noon there. */
export const noon = (day) => {
	const time = /^\d{4}-\d\d-\d\d$/.test(day) ? Date.parse(`${day}T12:00:00+09:00`) : NaN;
	if (Number.isNaN(time)) throw new Error(`not a day: ${day}`);
	return time;
};

/** 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. Main terms of Meeus, Astronomical Algorithms, ch. 48. */
export function phaseOf(time) {
	const T = centuries(time);
	const D = 297.8501921 + 445267.1114034 * T;
	const M = 357.5291092 + 35999.0502909 * T;
	const m = 134.9633964 + 477198.8675055 * T;
	return turn(D + 6.289 * sin(m) - 2.1 * sin(M) + 1.274 * sin(2 * D - m) + 0.658 * sin(2 * D) + 0.214 * sin(2 * m) + 0.11 * sin(D)) / 360;
}

// The Chinese calendar is worked out here because Intl is a day off when a new
// moon falls close to midnight, as for all of the first month of 2027.
// Its days begin at midnight in UTC+8, and are counted from 1970-01-01.
const chinaDay = (time) => Math.floor((time + 8 * 36e5) / DAY);

/** The time of new moon number k, counted from January 2000, good to a few seconds. Meeus, ch. 49. */
function newMoon(k) {
	const T = k / 1236.85;
	const E = 1 - 0.002516 * T - 0.0000074 * T * T;
	const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T;
	const m = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
	const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T;
	const O = 124.7746 - 1.56375588 * k + 0.0020672 * T * T;
	let day = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T;
	for (const [size, angle] of [
		[-0.4072, m], [0.17241 * E, M], [0.01608, 2 * m], [0.01039, 2 * F], [0.00739 * E, m - M], [-0.00514 * E, m + M],
		[0.00208 * E * E, 2 * M], [-0.00111, m - 2 * F], [-0.00057, m + 2 * F], [0.00056 * E, 2 * m + M], [-0.00042, 3 * m],
		[0.00042 * E, M + 2 * F], [0.00038 * E, M - 2 * F], [-0.00024 * E, 2 * m - M], [-0.00017, O], [-0.00007, m + 2 * M],
		[0.00004, 2 * m - 2 * F], [0.00004, 3 * M], [0.00003, m + M - 2 * F], [0.00003, 2 * m + 2 * F], [-0.00003, m + M + 2 * F],
		[0.00003, m - M + 2 * F], [-0.00002, m - M - 2 * F], [-0.00002, 3 * m + M], [0.00002, 4 * m],
		[0.000325, 299.77 + 0.107408 * k - 0.009173 * T * T], [0.000165, 251.88 + 0.016321 * k], [0.000164, 251.83 + 26.651886 * k],
		[0.000126, 349.42 + 36.412478 * k], [0.00011, 84.66 + 18.206239 * k], [0.000062, 141.74 + 53.303771 * k],
		[0.00006, 207.14 + 2.453732 * k], [0.000056, 154.84 + 7.30686 * k], [0.000047, 34.52 + 27.261239 * k],
		[0.000042, 207.19 + 0.121824 * k], [0.00004, 291.34 + 1.844379 * k], [0.000037, 161.72 + 24.198154 * k],
		[0.000035, 239.56 + 25.513099 * k], [0.000023, 331.55 + 3.592518 * k],
	]) day += size * sin(angle);
	// From the even time of astronomy to that of clocks, about 70 seconds apart these decades.
	return (day - 2440587.5) * DAY - 70e3;
}

/** Where the Sun stands along its yearly way, in degrees; 270 is the winter solstice. Meeus, ch. 25. */
function sunAt(time) {
	const T = centuries(time + 70e3);
	const M = 357.52911 + 35999.05029 * T;
	const way = 280.46646 + 36000.76983 * T + (1.914602 - 0.004817 * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
	return turn(way - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * T));
}

const firstDay = (k) => chinaDay(newMoon(k));
/** Which twelfth of its way the Sun is in when month k begins; a month in which that doesn't change is a leap month. */
const sectorOf = (k) => Math.floor(sunAt(firstDay(k) * DAY - 8 * 36e5) / 30);
/** The month with the winter solstice in it is always the eleventh. */
const isEleventh = (k) => [7, 8].includes(sectorOf(k)) && sectorOf(k + 1) >= 9;

const NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '腊'];
const NUMERALS = '一二三四五六七八九十';

/** The day in the Chinese calendar: its text, which day of the month it is, and how many that month has. */
export function lunarOf(day) {
	const date = Math.floor(noon(day) / DAY);
	let k = Math.round((noon(day) / DAY - 10962.6) / 29.530588861) + 1;
	while (firstDay(k) > date) k--;
	let eleventh = k;
	while (!isEleventh(eleventh)) eleventh--;
	let next = eleventh + 12;
	while (!isEleventh(next)) next++;
	let month = 10, leapDone = next - eleventh === 12, leap = false;
	for (let i = eleventh + 1; i <= k; i++) {
		leap = !leapDone && sectorOf(i) === sectorOf(i + 1);
		if (leap) leapDone = true;
		else month++;
	}
	const n = date - firstDay(k) + 1;
	const tens = n <= 10 ? '初' : n < 20 ? '十' : n === 20 ? '二' : n < 30 ? '廿' : '三';
	return { text: `${leap ? '闰' : ''}${NAMES[month % 12]}月${tens}${NUMERALS[(n - 1) % 10]}`, day: n, length: firstDay(k + 1) - firstDay(k) };
}
