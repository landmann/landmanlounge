import { interpolateZoom, type ZoomView } from 'd3-interpolate';
import type { Atlas } from '../lib/atlas';
import { pursuits, type Drawing, type Pursuit } from '../lib/pursuits';

type Point = { x: number; y: number };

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
const etch = ({ body, wash, lines, hatching }: Drawing) => ({
	body: new Path2D(body),
	wash: new Path2D(wash),
	lines: new Path2D(lines),
	hatching: new Path2D(hatching),
});
const drawings: Record<Pursuit, ReturnType<typeof etch>> = {
	education: etch(pursuits.education.drawing),
	internship: etch(pursuits.internship.drawing),
	work: etch(pursuits.work.drawing),
	nomad: etch(pursuits.nomad.drawing),
};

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

const scenes = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
const places = scenes.filter((scene) => scene.dataset.scene === 'place');
const ports = [...document.querySelectorAll<HTMLElement>('[data-port]')];
const markers = [...new Map(atlas.anchors.map((anchor, index) => [anchor.place, { ...anchor, index }] as const).reverse()).values()].reverse()
	.sort((a, b) => Number(a.kind === 'stop') - Number(b.kind === 'stop'));
const keys = [...document.querySelectorAll<HTMLElement>('[data-pursuit]')];

let width = 0;
let height = 0;
let ratio = 1;
let views: ZoomView[] = [];
let flights: ((t: number) => ZoomView)[] = [];
let holds: { start: number; end: number }[] = [];

function measure() {
	width = innerWidth;
	height = innerHeight;
	ratio = Math.min(devicePixelRatio, 1.5);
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
		...atlas.anchors.map(({ kind, x, y }): ZoomView => {
			const wide = kind === 'stop' ? close : far;
			const shift = kind === 'stop' ? 0 : width > 720 ? wide * -0.14 : 0;
			const drop = kind === 'stop' || width > 720 ? 0 : (wide / aspect) * 0.16;
			return [x + shift, y + drop, wide];
		}),
		whole,
	];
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

function ship({ x, y }: Point, size: number) {
	pen.save();
	pen.translate(x, y);
	pen.scale(size, size);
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
	for (const { path } of seen) {
		pen.fill(path);
		pen.stroke(path);
	}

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

	const here = atlas.anchors[Math.round(sailed)].place;
	const overview = viewWidth > views[0][2] * 0.75;
	for (const marker of markers) {
		const visited = sailed >= marker.index - 0.02;
		const isStop = marker.kind === 'stop';
		const reach = unit * 150;
		if (marker.x < left - reach || marker.x > right + reach || marker.y < top - reach || marker.y > bottom + reach) continue;
		if (!visited && !(isStop && overview)) continue;
		const size = unit * (overview ? (isStop ? 0.85 : 0.5) : isStop ? 1.3 : 1.1);
		const { body, wash, lines, hatching } = drawings[marker.pursuit];
		pen.save();
		pen.translate(marker.x, marker.y);
		pen.scale(size, size);
		pen.fillStyle = shore;
		for (const solid of [body, wash]) {
			pen.fill(solid);
			pen.strokeStyle = shore;
			pen.lineWidth = 4;
			pen.stroke(solid);
		}
		for (const solid of [body, wash]) {
			pen.fillStyle = shore;
			pen.fill(solid);
			if (solid === wash && visited) {
				pen.globalAlpha = 0.62;
				pen.fillStyle = pursuits[marker.pursuit].color;
				pen.fill(solid);
				pen.globalAlpha = 1;
			}
			pen.strokeStyle = visited ? ink : 'rgba(59, 42, 26, 0.5)';
			pen.lineWidth = 1.1;
			pen.stroke(solid);
		}
		pen.lineWidth = 0.9;
		pen.stroke(lines);
		pen.lineWidth = 0.45;
		pen.stroke(hatching);
		pen.restore();
		const labelled = isStop ? !overview || width > 720 : !overview && marker.place === here;
		if (!labelled) continue;
		const side = marker.label === 'left' ? -1 : 1;
		pen.font = `${unit * (isStop ? 19 : 22)}px "IM Fell English"`;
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
	}

	const leg = sailed - Math.floor(sailed);
	if (leg > 0.02 && leg < 0.98) ship({ x: tip.x, y: tip.y - unit * 14 }, unit * 1.5);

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
document.fonts.load('20px "IM Fell English"').then(request);
document.fonts.load('italic 20px "IM Fell English"').then(request);
