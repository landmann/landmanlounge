import { geoCentroid, geoDistance, geoGraticule, geoNaturalEarth1, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import type { Geometry, MultiPolygon, Polygon } from 'geojson';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { journey } from './journey';
import { landmarks, type Landmark } from './landmarks';
import type { Pursuit } from './pursuits';

export interface Flag {
	place: string;
	x: number;
	y: number;
}

export interface Anchor {
	kind: 'stop' | 'port';
	pursuit: Pursuit;
	place: string;
	country?: string;
	label: 'left' | 'right';
	x: number;
	y: number;
	cities?: Flag[];
}

export interface Atlas {
	width: number;
	height: number;
	land: { path: string; box: Box }[];
	washes: { path: string; box: Box; tints: { anchor: number; pursuit: Pursuit }[] }[];
	drawings: Record<string, Landmark>;
	graticule: string;
	outline: string;
	anchors: Anchor[];
	seas: { name: string; x: number; y: number; size: number }[];
}

const width = 4000;
const height = 2080;
const smallestIsland = 7;
const pointSpacing = 2.5;
const smallestRing = 6;
const largestLand = 3_000_000;
const overseas = 0.8;

type Position = [number, number];
interface Visit {
	place: string;
	territory: string;
	pursuit: Pursuit;
	coordinates: Position;
}
type Box = [number, number, number, number];
type Shapes = GeometryCollection<{ name: string }>;
type World = Topology<{ countries: Shapes; land: GeometryCollection }>;
type States = Topology<{ states: Shapes }>;

const load = <T>(file: string): T => JSON.parse(readFileSync(createRequire(import.meta.url).resolve(file), 'utf8'));

function thinArcs<T extends Topology>(topology: T, project: (position: Position) => Position | null): T {
	const { transform } = topology;
	const arcs = topology.arcs.map((arc) => {
		let x = 0;
		let y = 0;
		const points = arc.map(([dx, dy]): Position => {
			if (!transform) return [dx, dy];
			x += dx;
			y += dy;
			return [x * transform.scale[0] + transform.translate[0], y * transform.scale[1] + transform.translate[1]];
		});
		const kept = points.slice(0, 1);
		let last = project(points[0]);
		for (const point of points.slice(1, -1)) {
			const spot = project(point);
			if (spot && last && Math.hypot(spot[0] - last[0], spot[1] - last[1]) < pointSpacing) continue;
			kept.push(point);
			last = spot;
		}
		kept.push(points[points.length - 1]);
		return kept.length < smallestRing ? points : kept;
	});
	return { ...topology, transform: undefined, arcs };
}

const polygonsOf = (geometry: Geometry): Polygon[] =>
	geometry.type === 'Polygon'
		? [geometry]
		: geometry.type === 'MultiPolygon'
			? geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }))
			: [];

export function buildAtlas(): Atlas {
	const projection = geoNaturalEarth1()
		.rotate([-11, 0])
		.fitSize([width, height], { type: 'Sphere' });
	const draw = geoPath(projection).digits(0);
	const at = (longitude: number, latitude: number) => {
		const point = projection([longitude, latitude]);
		if (!point) throw new Error(`No map position for ${longitude}, ${latitude}`);
		return { x: Math.round(point[0] * 10) / 10, y: Math.round(point[1] * 10) / 10 };
	};

	const project = (position: Position) => projection(position);
	const world = thinArcs(load<World>('world-atlas/countries-50m.json'), project);
	const union = thinArcs(load<States>('us-atlas/states-10m.json'), project);
	const boxOf = (shape: GeoPermissibleObjects): Box => {
		const [[left, top], [right, bottom]] = draw.bounds(shape);
		return [Math.round(left), Math.round(top), Math.round(right), Math.round(bottom)];
	};

	const land: Atlas['land'] = [];
	for (const { geometry } of feature(world, world.objects.land).features) {
		for (const polygon of polygonsOf(geometry)) {
			const path = draw(polygon);
			const area = draw.area(polygon);
			if (!path || area < smallestIsland || area > largestLand) continue;
			land.push({ path, box: boxOf(polygon) });
		}
	}

	const visits = journey.flatMap((chapter): Visit[] =>
		chapter.kind === 'stop'
			? [{ ...chapter, territory: chapter.territory }]
			: chapter.ports.map((port) => ({ ...port, pursuit: chapter.pursuit, territory: port.territory ?? port.place })),
	);
	const territories = [
		...feature(world, world.objects.countries).features,
		...feature(union, union.objects.states).features,
	];
	const washes = [...new Set(visits.map(({ territory }) => territory))].map((name) => {
		const match = territories.find(({ properties }) => properties?.name === name);
		const home = visits.find(({ territory }) => territory === name);
		if (!match || !home) throw new Error(`No territory named ${name}`);
		const nearby = polygonsOf(match.geometry).filter((polygon) => geoDistance(geoCentroid(polygon), home.coordinates) < overseas);
		const sizable = nearby.filter((polygon) => draw.area(polygon) >= smallestIsland);
		const parts = sizable.length > 0 ? sizable : nearby;
		const shape: MultiPolygon = { type: 'MultiPolygon', coordinates: parts.map(({ coordinates }) => coordinates) };
		return {
			path: draw(shape) ?? '',
			box: boxOf(shape),
			tints: visits.flatMap(({ territory, pursuit }, anchor) => (territory === name ? [{ anchor, pursuit }] : [])),
		};
	});

	const drawings = Object.fromEntries(
		visits.map(({ place }) => {
			const landmark = landmarks[place];
			if (!landmark) throw new Error(`No landmark drawn for ${place}`);
			return [place, landmark];
		}),
	);

	return {
		width,
		height,
		land,
		washes,
		drawings,
		graticule: draw(geoGraticule().step([15, 15])()) ?? '',
		outline: draw({ type: 'Sphere' }) ?? '',
		anchors: journey.flatMap((chapter): Anchor[] =>
			chapter.kind === 'stop'
				? [{ kind: 'stop', pursuit: chapter.pursuit, place: chapter.place, country: chapter.country, label: chapter.label ?? 'right', ...at(...chapter.coordinates) }]
				: chapter.ports.map((port) => ({ kind: 'port', pursuit: chapter.pursuit, place: port.place, country: port.country, label: 'right', ...at(...port.coordinates), cities: port.cities?.map(({ place, coordinates }) => ({ place, ...at(...coordinates) })) })),
		),
		seas: [
			{ name: 'Atlantic Ocean', ...at(-38, 27), size: 34 },
			{ name: 'South Atlantic', ...at(-14, -26), size: 30 },
			{ name: 'Pacific Ocean', ...at(-122, -8), size: 40 },
			{ name: 'North Pacific', ...at(168, 32), size: 30 },
			{ name: 'Indian Ocean', ...at(78, -18), size: 34 },
		],
	};
}
