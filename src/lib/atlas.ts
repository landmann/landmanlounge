import { geoGraticule, geoNaturalEarth1, geoPath } from 'd3-geo';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { journey } from './journey';
import type { Pursuit } from './pursuits';

export interface Anchor {
	kind: 'stop' | 'port';
	pursuit: Pursuit;
	place: string;
	label: 'left' | 'right';
	x: number;
	y: number;
}

export interface Atlas {
	width: number;
	height: number;
	land: { path: string; box: [number, number, number, number] }[];
	graticule: string;
	outline: string;
	anchors: Anchor[];
	seas: { name: string; x: number; y: number; size: number }[];
}

const width = 4000;
const height = 2080;
const smallestIsland = 7;
const pointSpacing = 4;

type LandTopology = Topology<{ land: GeometryCollection }>;

function thin(path: string): string {
	return path
		.split('Z')
		.filter((ring) => ring.startsWith('M'))
		.map((ring) => {
			const points = ring.slice(1).split('L').map((pair) => pair.split(',').map(Number));
			const kept = points.slice(0, 1);
			for (const [x, y] of points) {
				const [lastX, lastY] = kept[kept.length - 1];
				if (Math.hypot(x - lastX, y - lastY) >= pointSpacing) kept.push([x, y]);
			}
			return kept.length > 2 ? `M${kept.map((point) => point.join()).join('L')}Z` : '';
		})
		.join('');
}

export function buildAtlas(): Atlas {
	const file = createRequire(import.meta.url).resolve('world-atlas/land-50m.json');
	const topology: LandTopology = JSON.parse(readFileSync(file, 'utf8'));
	const projection = geoNaturalEarth1()
		.rotate([-11, 0])
		.fitSize([width, height], { type: 'Sphere' });
	const draw = geoPath(projection).digits(0);
	const at = (longitude: number, latitude: number) => {
		const point = projection([longitude, latitude]);
		if (!point) throw new Error(`No map position for ${longitude}, ${latitude}`);
		return { x: Math.round(point[0] * 10) / 10, y: Math.round(point[1] * 10) / 10 };
	};

	const land: Atlas['land'] = [];
	for (const { geometry } of feature(topology, topology.objects.land).features) {
		const polygons =
			geometry.type === 'MultiPolygon'
				? geometry.coordinates
				: geometry.type === 'Polygon'
					? [geometry.coordinates]
					: [];
		for (const coordinates of polygons) {
			const polygon = { type: 'Polygon' as const, coordinates };
			const path = thin(draw(polygon) ?? '');
			if (!path || draw.area(polygon) < smallestIsland) continue;
			const [[left, top], [right, bottom]] = draw.bounds(polygon);
			land.push({ path, box: [left, top, right, bottom].map(Math.round) as Atlas['land'][0]['box'] });
		}
	}

	return {
		width,
		height,
		land,
		graticule: draw(geoGraticule().step([15, 15])()) ?? '',
		outline: draw({ type: 'Sphere' }) ?? '',
		anchors: journey.flatMap((chapter): Anchor[] =>
			chapter.kind === 'stop'
				? [{ kind: 'stop', pursuit: chapter.pursuit, place: chapter.place, label: chapter.label ?? 'right', ...at(...chapter.coordinates) }]
				: chapter.ports.map((port) => ({ kind: 'port', pursuit: chapter.pursuit, place: port.place, label: 'right', ...at(...port.coordinates) })),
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
