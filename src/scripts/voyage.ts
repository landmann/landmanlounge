import { interpolateZoom, type ZoomView } from 'd3-interpolate';
import type { Atlas } from '../lib/atlas';
import type { Landmark } from '../lib/landmarks';
import { pursuits } from '../lib/pursuits';

type Point = { x: number; y: number };
type Nameplate = { place: string; x: number; y: number; dx: number; dy: number; align: 'left' | 'right' };

const ink = '#3b2a1a';
const route = '#a63a24';
const sea = '#f4ecd8';
const shore = '#faf5e6';
const wake = 'rgba(59, 42, 26, 0.16)';

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const span = (value: number, from: number, to: number) => clamp((value - from) / (to - from));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function find<T extends Element>(selector: string): T {
	const element = document.querySelector<T>(selector);
	if (!element) throw new Error(`Missing ${selector}`);
	return element;
}

const atlas: Atlas = JSON.parse(find('#atlas').textContent ?? '');
const canvas = find<HTMLCanvasElement>('#chart');
const brush = canvas.getContext('2d', { alpha: false });
if (!brush) throw new Error('Canvas is unavailable');
const pen: CanvasRenderingContext2D = brush;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const land = atlas.land.map(({ path, box }) => ({ path: new Path2D(path), box }));
const graticule = new Path2D(atlas.graticule);
const outline = new Path2D(atlas.outline);
const washDetail = 1.5;
const washMargin = 2;
const plate = { left: 38, top: 60, width: 76, height: 68, detail: 3 };

function engrave({ shapes, lines, hatching }: Landmark) {
	const sheet = document.createElement('canvas');
	sheet.width = plate.width * plate.detail;
	sheet.height = plate.height * plate.detail;
	const nib = sheet.getContext('2d');
	if (!nib) throw new Error('Canvas is unavailable');
	const outlines = shapes.map((shape) => new Path2D(shape));
	nib.scale(plate.detail, plate.detail);
	nib.translate(plate.left, plate.top);
	nib.lineJoin = 'round';
	nib.lineCap = 'round';
	nib.fillStyle = shore;
	nib.strokeStyle = shore;
	nib.lineWidth = 4;
	for (const outline of outlines) nib.stroke(outline);
	nib.strokeStyle = ink;
	nib.lineWidth = 1;
	for (const outline of outlines) {
		nib.fill(outline);
		nib.stroke(outline);
	}
	nib.lineWidth = 0.75;
	nib.stroke(new Path2D(lines));
	nib.lineWidth = 0.4;
	nib.stroke(new Path2D(hatching));
	return sheet;
}

const drawings = new Map(Object.entries(atlas.drawings).map(([place, landmark]) => [place, engrave(landmark)]));

const legs = atlas.anchors.slice(1).map((to, index) => {
	const from = atlas.anchors[index];
	const length = Math.hypot(to.x - from.x, to.y - from.y);
	const bend = length * (index % 2 ? -0.16 : 0.18);
	const control = {
		x: (from.x + to.x) / 2 - ((to.y - from.y) / length) * bend,
		y: (from.y + to.y) / 2 + ((to.x - from.x) / length) * bend,
	};
	const points: Point[] = [];
	for (let step = 0; step <= 90; step++) {
		const t = step / 90;
		const wobble = Math.sin(t * Math.PI) * Math.sin(t * 19 + index) * Math.min(4, length * 0.02);
		points.push({
			x: (1 - t) ** 2 * from.x + 2 * t * (1 - t) * control.x + t * t * to.x,
			y: (1 - t) ** 2 * from.y + 2 * t * (1 - t) * control.y + t * t * to.y + wobble,
		});
	}
	return points;
});

const shoreline = 14;
const shortestSail = 60;

function isAshore({ x, y }: Point) {
	pen.lineWidth = shoreline;
	return land.some(
		({ path, box }) =>
			x > box[0] - shoreline &&
			x < box[2] + shoreline &&
			y > box[1] - shoreline &&
			y < box[3] + shoreline &&
			(pen.isPointInPath(path, x, y) || pen.isPointInStroke(path, x, y)),
	);
}

const ashore = legs.map((points) => {
	const dry = points.map(isAshore);
	let start = 0;
	while (start < points.length) {
		let end = start;
		while (end + 1 < points.length && dry[end + 1] === dry[start]) end++;
		const crossing = Math.hypot(points[end].x - points[start].x, points[end].y - points[start].y);
		if (!dry[start] && crossing < shortestSail) dry.fill(true, start, end + 1);
		start = end + 1;
	}
	return dry;
});

const longHaul = 450;
const flown = legs.map((points) => {
	const end = points[points.length - 1];
	return Math.hypot(end.x - points[0].x, end.y - points[0].y) > longHaul;
});

const scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
const places = scenes.filter((scene) => scene.dataset.scene === 'place');
const ports = [...document.querySelectorAll<HTMLElement>('[data-port]')];
const markers = [...new Map(atlas.anchors.map((anchor, index) => [anchor.place, { ...anchor, index }] as const).reverse()).values()].reverse()
	.sort((a, b) => Number(a.kind === 'stop') - Number(b.kind === 'stop'));
const flags = [...new Map(atlas.anchors.flatMap(({ cities }, index) => (cities ?? []).map((flag) => [flag.place, { ...flag, index }] as const)).reverse()).values()].sort((a, b) => a.y - b.y);
const keys = [...document.querySelectorAll<HTMLElement>('[data-pursuit]')];

let width = 0;
let height = 0;
let ratio = 1;
let views: ZoomView[] = [];
let flights: ((t: number) => ZoomView)[] = [];
let holds: { start: number; end: number }[] = [];
let nameplates: Nameplate[][] = [];

let townType = 20;
const closestScale = 4.5;

function nameTowns(anchor: Atlas['anchors'][number], [centerX, , viewWidth]: ZoomView): Nameplate[] {
	const scale = width / viewWidth;
	const rim = centerX * scale - width / 2;
	pen.font = `${townType}px "IM Fell English"`;
	const cities = anchor.cities ?? [];
	const taken: [number, number, number, number][] = cities.map(({ x, y }) => [x * scale - 3, y * scale - 18, x * scale + 12, y * scale + 2]);
	taken.push([rim - 1000, -1e6, rim + 10, 1e6], [rim + width - 10, -1e6, rim + width + 1000, 1e6]);
	for (const marker of markers) {
		const size = marker.kind === 'stop' ? 1.3 : 1.1;
		const center = marker.x * scale - (marker.cities ? size * 46 : 0);
		taken.push([center - size * 28, marker.y * scale - size * 46, center + size * 28, marker.y * scale + size * 4]);
	}
	return cities.map(({ place, x, y }, index) => {
		const breadth = pen.measureText(place).width;
		const tall = townType * (index === 0 ? 1.75 : 1);
		const spots = [
			{ dx: 16, dy: 2, align: 'left' },
			{ dx: -8, dy: 2, align: 'right' },
			{ dx: 4, dy: 20, align: 'left' },
			{ dx: 0, dy: -22, align: 'left' },
			{ dx: 0, dy: 22, align: 'right' },
			{ dx: 0, dy: -22, align: 'right' },
		] as const;
		const frames = spots.map(({ dx, dy, align }): [number, number, number, number] => {
			const start = x * scale + dx - (align === 'right' ? breadth : 0);
			const base = y * scale + dy;
			return [start, base - townType * 0.8, start + breadth, base - townType * 0.8 + tall];
		});
		const clashes = frames.map(([left, top, right, bottom]) =>
			taken.reduce((sum, box) => sum + Math.max(0, Math.min(right, box[2]) - Math.max(left, box[0])) * Math.max(0, Math.min(bottom, box[3]) - Math.max(top, box[1])), 0),
		);
		const best = clashes.indexOf(Math.min(...clashes));
		taken.push(frames[best]);
		return { place, x, y, ...spots[best] };
	});
}

function survey(cities: Point[], aspect: number, far: number, cardTop: number): ZoomView {
	const legendFoot = 140;
	const gap = (cardTop - legendFoot) / height;
	const middle = (cardTop + legendFoot) / 2 / height;
	const xs = cities.map(({ x }) => x);
	const ys = cities.map(({ y }) => y);
	const roomy = width > 720;
	const broad = Math.max(...xs) - Math.min(...xs);
	const deep = Math.max(...ys) - Math.min(...ys);
	const wide = cities.length === 1 ? far * 0.6 : Math.max(width / closestScale, Math.min(far, Math.max(broad / 0.3, (deep * aspect) / (roomy ? 0.6 : gap * 0.6))));
	return [
		(Math.max(...xs) + Math.min(...xs)) / 2 - wide * (roomy ? 0.16 : -0.12),
		(Math.max(...ys) + Math.min(...ys)) / 2 + (wide / aspect) * (roomy ? -0.05 : 0.48 - middle),
		wide,
	];
}

function measure() {
	width = innerWidth;
	height = innerHeight;
	ratio = Math.min(devicePixelRatio, 1.5);
	townType = width > 720 ? 20 : 16;
	canvas.width = width * ratio;
	canvas.height = height * ratio;

	const xs = atlas.anchors.map((anchor) => anchor.x);
	const ys = atlas.anchors.map((anchor) => anchor.y);
	const aspect = width / height;
	const reach = Math.max(...xs) - Math.min(...xs) + 340;
	const tall = (Math.max(...ys) - Math.min(...ys) + 260) * aspect;
	const whole: ZoomView = [
		(Math.max(...xs) + Math.min(...xs)) / 2,
		(Math.max(...ys) + Math.min(...ys)) / 2,
		Math.max(reach, tall),
	];
	const close = Math.max(360, Math.min(620, width * 0.45));
	const far = Math.max(620, Math.min(1300, width * 0.9));
	views = [
		whole,
		...atlas.anchors.map(({ kind, x, y, cities }, index): ZoomView => {
			if (cities) return survey(cities, aspect, far, find<HTMLElement>(`.note:has([data-port="${index}"])`).offsetTop);
			const wide = kind === 'stop' ? close : far;
			const shift = kind === 'stop' ? 0 : width > 720 ? wide * -0.14 : 0;
			const drop = kind === 'stop' || width > 720 ? 0 : (wide / aspect) * 0.16;
			return [x + shift, y + drop, wide];
		}),
		whole,
	];
	nameplates = atlas.anchors.map((anchor, index) => nameTowns(anchor, views[index + 1]));
	flights = views.slice(1).map((to, index) => interpolateZoom(views[index], to));
	holds = scenes.flatMap((scene) => {
		const start = scene.offsetTop;
		const length = Math.max(0, scene.offsetHeight - height);
		if (scene.dataset.scene === 'place') return [{ start: start + length * 0.12, end: start + length * 0.86 }];
		if (scene.dataset.scene === 'end') return [{ start: start + length * 0.6, end: start + length }];
		if (scene.dataset.scene === 'open') return [{ start, end: start + length }];
		const count = scene.querySelectorAll('[data-port]').length;
		const slot = length / count;
		return Array.from({ length: count }, (_, port) => ({
			start: start + slot * (port + 0.32),
			end: start + slot * (port + 0.72),
		}));
	});
}

function trace(points: Point[], progress: number) {
	const end = progress * (points.length - 1);
	const whole = Math.floor(end);
	pen.beginPath();
	pen.moveTo(points[0].x, points[0].y);
	for (let i = 1; i <= whole; i++) pen.lineTo(points[i].x, points[i].y);
	const a = points[whole];
	const b = points[Math.min(whole + 1, points.length - 1)];
	const tip = { x: a.x + (b.x - a.x) * (end - whole), y: a.y + (b.y - a.y) * (end - whole) };
	pen.lineTo(tip.x, tip.y);
	pen.stroke();
	return tip;
}

function ship({ x, y }: Point, size: number, heading: number) {
	pen.save();
	pen.translate(x, y);
	pen.scale(size * heading, size);
	pen.lineWidth = 1.1;
	pen.strokeStyle = ink;
	pen.fillStyle = shore;
	const shapes = [
		'M-13 3 Q-11 11 -5 11 L7 11 Q12 10 15 2 Q8 6 0 6 Q-8 6 -13 3Z',
		'M0 -15 Q9 -8 2 2 L-1 2 Q4 -7 0 -15Z',
		'M-7 -11 Q1 -5 -5 3 L-8 3 Q-4 -4 -7 -11Z',
		'M7 -9 Q14 -4 9 2 L6 2 Q10 -3 7 -9Z',
	];
	for (const shape of shapes) {
		const path = new Path2D(shape);
		pen.fill(path);
		pen.stroke(path);
	}
	pen.fillStyle = route;
	pen.fill(new Path2D('M0 -20 L7 -18 L0 -15Z'));
	pen.restore();
}

const wheel = (x: number, radius: number) =>
	`M${x - radius} ${-radius}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;
const locomotive = {
	tinted: new Path2D('M-13 -18L0 -18L0 -20.5L-13 -20.5ZM-34 -15L-15 -15L-15 -4L-34 -4ZM10.5 -12L9 -20L16 -20L14.5 -12Z'),
	plain: new Path2D('M-11 -18L-2 -18L-2 -4L-11 -4ZM-2 -12.5L14 -12.5Q17 -12.5 17 -8.5L17 -4L-2 -4ZM2 -12.5Q5 -18 8 -12.5ZM17 -4.5L23 0L15 0ZM-36 -15L-13.5 -15L-15 -17.5L-34.5 -17.5Z'),
	wheels: new Path2D([wheel(-6.5, 4), wheel(3, 4), wheel(12, 2.6), wheel(-29.5, 2.8), wheel(-19.5, 2.8)].join('')),
	lines: new Path2D('M-15 -5L-11 -5M-6.5 -4L3 -4M-31 -12.5L-28 -12.5L-28 -8.5L-31 -8.5ZM-26 -12.5L-23 -12.5L-23 -8.5L-26 -8.5ZM-21 -12.5L-18 -12.5L-18 -8.5L-21 -8.5ZM-9 -16L-4.5 -16L-4.5 -11.5L-9 -11.5ZM0 -9.5L16 -9.5M0 -8L16 -8M0 -6.5L16 -6.5M12.5 -22Q11 -27 6 -25Q4 -30 -2 -27Q-5 -32 -11 -28.5Q-16 -32 -20 -28.5M9 -24.5Q5 -22.5 1 -24.5Q-4 -22.5 -8 -25.5'),
};

function train({ x, y }: Point, size: number, heading: number) {
	pen.save();
	pen.translate(x, y);
	pen.scale(size * heading, size);
	const { tinted, plain, wheels, lines } = locomotive;
	for (const part of [tinted, plain, wheels]) {
		pen.strokeStyle = shore;
		pen.lineWidth = 4;
		pen.stroke(part);
	}
	pen.strokeStyle = ink;
	pen.lineWidth = 1;
	for (const part of [plain, tinted, wheels]) {
		pen.fillStyle = part === tinted ? route : shore;
		pen.fill(part);
		pen.stroke(part);
	}
	pen.lineWidth = 0.6;
	pen.stroke(lines);
	pen.restore();
}

const aircraft = {
	wings: new Path2D('M9 -2L9.5 -22Q6.5 -25 3 -22L0 -2ZM9 2L9.5 22Q6.5 25 3 22L0 2ZM-13 -1.5L-12.5 -9Q-15 -10.5 -17.5 -9L-18 -1.5ZM-13 1.5L-12.5 9Q-15 10.5 -17.5 9L-18 1.5Z'),
	body: new Path2D('M20 0Q18 -3.8 9 -3.4L-17 -1.4L-20 0L-17 1.4L9 3.4Q18 3.8 20 0Z'),
	lines: new Path2D('M21 -7Q22.5 -3.5 21 0Q22.5 3.5 21 7M20 0L21 0M1.6 -10L9.2 -10M2.2 -14L9.3 -14M2.7 -18L9.4 -18M1.6 10L9.2 10M2.2 14L9.3 14M2.7 18L9.4 18M1 -6L9 -6M1 6L9 6M5 -2Q8 -2 8 0Q8 2 5 2Q3 0 5 -2ZM-20 0L-13 0M14 -3L14 3M11.5 -3.3L11.5 3.3'),
};

function plane({ x, y }: Point, size: number, angle: number) {
	pen.save();
	pen.translate(x, y);
	pen.rotate(angle);
	pen.scale(size, size);
	const { wings, body, lines } = aircraft;
	pen.strokeStyle = shore;
	pen.lineWidth = 4;
	for (const part of [wings, body]) pen.stroke(part);
	pen.strokeStyle = ink;
	pen.lineWidth = 1;
	for (const part of [wings, body]) {
		pen.fillStyle = part === wings ? route : shore;
		pen.fill(part);
		pen.stroke(part);
	}
	pen.lineWidth = 0.6;
	pen.stroke(lines);
	pen.restore();
}

const pennant = { cloth: new Path2D('M0.5 -19Q6 -22 10 -19Q13 -17 17 -18L13 -14.5L16.5 -11Q12 -9.5 9 -11.5Q5 -13.5 0.5 -11Z'), lines: new Path2D('M0 0L0 -20.5M3 -17.5L3 -14M5 -18L5 -14M7 -18L7 -14.5M-3 0.5L3 0.5M-1.8 1.8L1.8 1.8') };

function flag({ x, y }: Point, size: number) {
	pen.save();
	pen.translate(x, y);
	pen.scale(size, size);
	pen.strokeStyle = shore;
	pen.lineWidth = 3.5;
	pen.stroke(pennant.cloth);
	pen.stroke(pennant.lines);
	pen.strokeStyle = ink;
	pen.fillStyle = shore;
	pen.lineWidth = 1.1;
	pen.fill(pennant.cloth);
	pen.stroke(pennant.cloth);
	pen.lineWidth = 0.9;
	pen.stroke(pennant.lines);
	pen.restore();
}

function compass(x: number, y: number, size: number) {
	pen.save();
	pen.translate(x, y);
	pen.strokeStyle = ink;
	pen.globalAlpha = 0.55;
	pen.lineWidth = 1;
	for (const radius of [0.62, 0.67]) {
		pen.beginPath();
		pen.arc(0, 0, size * radius, 0, Math.PI * 2);
		pen.stroke();
	}
	for (let point = 0; point < 8; point++) {
		const reach = point % 2 ? size * 0.55 : size;
		pen.save();
		pen.rotate((point * Math.PI) / 4);
		for (const side of [-1, 1]) {
			pen.beginPath();
			pen.moveTo(0, -reach);
			pen.lineTo(side * size * 0.13, -size * 0.13);
			pen.lineTo(0, 0);
			pen.closePath();
			pen.fillStyle = side > 0 ? ink : shore;
			pen.fill();
			pen.stroke();
		}
		pen.restore();
	}
	pen.fillStyle = ink;
	pen.font = `${size * 0.36}px "IM Fell English"`;
	pen.textAlign = 'center';
	pen.fillText('N', 0, -size * 1.1);
	pen.restore();
}

function paint(path: Path2D, [left, top, right, bottom]: [number, number, number, number], color: string) {
	const sheet = document.createElement('canvas');
	sheet.width = Math.max(1, (right - left + washMargin * 2) * washDetail);
	sheet.height = Math.max(1, (bottom - top + washMargin * 2) * washDetail);
	const wet = sheet.getContext('2d');
	if (!wet) throw new Error('Canvas is unavailable');
	wet.scale(washDetail, washDetail);
	wet.translate(washMargin - left, washMargin - top);
	wet.clip(path);
	wet.lineJoin = 'round';
	wet.globalAlpha = 0.24;
	wet.fillStyle = color;
	wet.fill(path);
	wet.globalAlpha = 0.4;
	wet.strokeStyle = color;
	wet.lineWidth = 9;
	wet.stroke(path);
	return sheet;
}

const washes = atlas.washes.map(({ path, box, tints }) => {
	const outline = new Path2D(path);
	const sheets = new Map([...new Set(tints.map(({ pursuit }) => pursuit))].map((pursuit) => [pursuit, paint(outline, box, pursuits[pursuit].color)]));
	return {
		box,
		tints: tints.flatMap(({ anchor, pursuit }) => {
			const sheet = sheets.get(pursuit);
			return sheet ? [{ anchor, sheet }] : [];
		}),
	};
});

function drawMap([centerX, centerY, viewWidth]: ZoomView, sailed: number) {
	const scale = width / viewWidth;
	const unit = 1 / scale;
	const left = centerX - viewWidth / 2;
	const top = centerY - height / 2 / scale;
	const right = left + viewWidth;
	const bottom = top + height / scale;
	const seen = land.filter(({ box }) => box[2] > left - 30 && box[0] < right + 30 && box[3] > top - 30 && box[1] < bottom + 30);

	pen.setTransform(ratio, 0, 0, ratio, 0, 0);
	pen.fillStyle = sea;
	pen.fillRect(0, 0, width, height);
	pen.setTransform(ratio * scale, 0, 0, ratio * scale, -left * scale * ratio, -top * scale * ratio);
	pen.lineJoin = 'round';
	pen.lineCap = 'round';

	pen.strokeStyle = 'rgba(59, 42, 26, 0.15)';
	pen.lineWidth = unit * 0.8;
	pen.stroke(graticule);
	pen.stroke(outline);

	for (const distance of [11, 5.5]) {
		pen.strokeStyle = wake;
		pen.lineWidth = unit * distance * 2;
		for (const { path } of seen) pen.stroke(path);
		pen.strokeStyle = sea;
		pen.lineWidth = unit * (distance * 2 - 1.8);
		for (const { path } of seen) pen.stroke(path);
	}
	pen.fillStyle = shore;
	pen.strokeStyle = ink;
	pen.lineWidth = unit * 1.3;
	for (const { path } of seen) pen.fill(path);
	for (const { box, tints } of washes) {
		if (box[2] < left || box[0] > right || box[3] < top || box[1] > bottom) continue;
		const latest = tints.findLastIndex(({ anchor }) => sailed >= anchor - 0.4);
		if (latest < 0) continue;
		const strength = clamp((sailed - tints[latest].anchor + 0.4) / 0.38);
		const size = [box[2] - box[0] + washMargin * 2, box[3] - box[1] + washMargin * 2] as const;
		const corner = [box[0] - washMargin, box[1] - washMargin] as const;
		if (latest > 0 && strength < 1) {
			pen.globalAlpha = 1 - strength;
			pen.drawImage(tints[latest - 1].sheet, ...corner, ...size);
		}
		pen.globalAlpha = strength;
		pen.drawImage(tints[latest].sheet, ...corner, ...size);
		pen.globalAlpha = 1;
	}
	pen.strokeStyle = ink;
	pen.lineWidth = unit * 1.3;
	for (const { path } of seen) pen.stroke(path);

	pen.fillStyle = 'rgba(59, 42, 26, 0.42)';
	pen.textAlign = 'center';
	for (const label of viewWidth < views[0][2] * 0.9 ? atlas.seas : []) {
		pen.font = `italic ${label.size}px "IM Fell English"`;
		pen.letterSpacing = `${label.size * 0.18}px`;
		pen.fillText(label.name, label.x, label.y);
	}
	pen.letterSpacing = '0px';

	pen.lineWidth = unit * 2.6;
	let tip: Point = atlas.anchors[0];
	legs.forEach((points, index) => {
		const progress = clamp(sailed - index);
		const { color, dash } = pursuits[atlas.anchors[index + 1].pursuit];
		pen.strokeStyle = color;
		pen.setLineDash(dash.map((length) => length * unit));
		if (progress > 0) tip = trace(points, progress);
	});
	pen.setLineDash([]);

	const arrived = Math.round(sailed);
	const here = atlas.anchors[arrived].place;
	const overview = viewWidth > views[0][2] * 0.75;
	for (const marker of markers) {
		const visited = sailed >= marker.index - 0.02;
		const isStop = marker.kind === 'stop';
		const reach = unit * 150;
		if (marker.x < left - reach || marker.x > right + reach || marker.y < top - reach || marker.y > bottom + reach) continue;
		if (!visited && !(isStop && overview)) continue;
		const small = width > 720 ? 1 : 0.55;
		const size = unit * (overview ? small * (isStop ? 0.85 : 0.5) : isStop ? 1.3 : 1.1);
		const drawing = drawings.get(marker.place);
		if (!drawing) continue;
		pen.globalAlpha = visited ? 1 : 0.5;
		const aside = marker.cities ? size * 46 : 0;
		pen.drawImage(drawing, marker.x - aside - plate.left * size, marker.y - plate.top * size, plate.width * size, plate.height * size);
		pen.globalAlpha = 1;
		const labelled = isStop ? !overview || width > 720 : !overview && marker.place === here;
		if (!labelled || marker.cities) continue;
		const side = marker.label === 'left' ? -1 : 1;
		const type = unit * (isStop ? 19 : 22);
		pen.font = `${type}px "IM Fell English"`;
		pen.textAlign = 'left';
		const breadth = pen.measureText(marker.place).width;
		const beside = side < 0 ? marker.x - unit * 16 - breadth : marker.x + unit * 16;
		const onScreen = marker.x > left && marker.x < right;
		const start = onScreen ? Math.max(left + unit * 12, Math.min(right - unit * 12 - breadth, beside)) : beside;
		pen.strokeStyle = shore;
		pen.lineWidth = unit * 5;
		pen.strokeText(marker.place, start, marker.y + unit * 24);
		pen.fillStyle = ink;
		pen.fillText(marker.place, start, marker.y + unit * 24);
		if (!marker.country) continue;
		pen.font = `${type * 0.75}px "IM Fell English"`;
		pen.strokeText(marker.country, start, marker.y + unit * 24 + type * 0.85);
		pen.fillText(marker.country, start, marker.y + unit * 24 + type * 0.85);
	}

	for (const town of overview && width <= 720 ? [] : flags) {
		if (sailed < town.index - 0.02) continue;
		if (town.x < left || town.x > right || town.y < top || town.y > bottom + unit * 30) continue;
		flag(town, unit * (overview ? 0.6 : width > 720 ? 1 : 0.8));
	}
	for (const [index, { place, x, y, dx, dy, align }] of (overview ? [] : nameplates[arrived]).entries()) {
		pen.textAlign = align;
		pen.strokeStyle = shore;
		pen.fillStyle = ink;
		pen.lineWidth = unit * 5;
		pen.font = `${unit * townType}px "IM Fell English"`;
		pen.strokeText(place, x + unit * dx, y + unit * dy);
		pen.fillText(place, x + unit * dx, y + unit * dy);
		if (index > 0) continue;
		pen.font = `${unit * townType * 0.75}px "IM Fell English"`;
		pen.strokeText(here, x + unit * dx, y + unit * (dy + townType * 0.85));
		pen.fillText(here, x + unit * dx, y + unit * (dy + townType * 0.85));
	}

	const leg = sailed - Math.floor(sailed);
	if (leg > 0.02 && leg < 0.98) {
		const points = legs[Math.floor(sailed)];
		const step = Math.min(points.length - 2, Math.floor(leg * (points.length - 1)));
		const heading = points[step + 1].x < points[step].x ? -1 : 1;
		const behind = points[Math.max(0, step - 8)];
		const ahead = points[Math.min(points.length - 1, step + 8)];
		if (flown[Math.floor(sailed)]) plane(tip, unit * 1.3, Math.atan2(ahead.y - behind.y, ahead.x - behind.x));
		else if (ashore[Math.floor(sailed)][step] || ashore[Math.floor(sailed)][step + 1]) train(tip, unit * 1.2, heading);
		else ship({ x: tip.x, y: tip.y - unit * 14 }, unit * 1.5, heading);
	}

	pen.setTransform(ratio, 0, 0, ratio, 0, 0);
	const rose = Math.min(54, width * 0.09);
	compass(width - rose - 28, height - rose - 34, rose);
}

function isEdge(port: HTMLElement, anchor: number, arrived: number) {
	const before = anchor > arrived && !port.previousElementSibling;
	const after = anchor < arrived && !port.nextElementSibling;
	return before || after;
}

function frame() {
	const y = scrollY;
	let index = 0;
	while (index < holds.length - 1 && y >= holds[index + 1].start) index++;
	const next = Math.min(index + 1, holds.length - 1);
	const raw = next === index ? 0 : span(y, holds[index].end, holds[next].start);
	const progress = calm.matches ? Math.round(raw) : ease(raw);
	const view = progress === 0 ? views[index] : flights[index](progress);
	let covered = false;
	for (const place of places) {
		const length = place.offsetHeight - height;
		const p = (y - place.offsetTop) / length;
		const open = span(p, 0.02, 0.34);
		const shut = span(p, 0.72, 0.96);
		const shown = calm.matches ? Number(p > 0.05 && p < 0.9) : open * (1 - shut);
		place.style.setProperty('--ink', `${shown}`);
		place.style.setProperty('--reach', calm.matches ? '160%' : `${ease(shown) * 130}%`);
		place.style.setProperty('--words', `${span(p, 0.2, 0.36) * (1 - span(p, 0.7, 0.82))}`);
		place.style.setProperty('--drift', calm.matches ? '1' : `${1.1 - clamp(p) * 0.1}`);
		place.classList.toggle('is-open', shown > 0.3);
		const picture = place.querySelector('img');
		if (shown === 1 && picture?.complete && picture.naturalWidth > 0) covered = true;
	}
	const sailed = Math.min(legs.length, Math.max(0, index - 1 + (index === 0 ? 0 : progress)));
	if (!covered) drawMap(view, sailed);
	const arrived = Math.round(sailed);
	const current = index > 0 && index < holds.length - 1 ? atlas.anchors[arrived].pursuit : null;
	for (const key of keys) key.classList.toggle('is-here', key.dataset.pursuit === current);
	for (const port of ports) {
		const anchor = Number(port.dataset.port);
		port.classList.toggle('is-here', anchor === arrived || isEdge(port, anchor, arrived));
		port.classList.toggle('is-seen', anchor <= arrived);
	}
}

let queued = false;
function request() {
	if (queued) return;
	queued = true;
	requestAnimationFrame(() => {
		queued = false;
		frame();
	});
}

function reset() {
	measure();
	request();
}

document.documentElement.classList.add('voyage');
const nearby = new IntersectionObserver(
	(entries, observer) => {
		for (const { isIntersecting, target } of entries) {
			if (!isIntersecting) continue;
			observer.unobserve(target);
			const picture = target.querySelector('img');
			if (picture) picture.loading = 'eager';
		}
	},
	{ rootMargin: '250% 0px' },
);
for (const place of places) nearby.observe(place);
addEventListener('scroll', request, { passive: true });
addEventListener('resize', reset);
calm.addEventListener('change', request);
reset();
document.fonts.load('20px "IM Fell English"').then(reset);
document.fonts.load('italic 20px "IM Fell English"').then(request);
