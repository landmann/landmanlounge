export interface Drawing {
	body: string;
	wash: string;
	lines: string;
	hatching: string;
}

const strokes = (from: number, to: number, step: number, top: (x: number) => number, bottom: (x: number) => number, lean = 0) => {
	const marks: string[] = [];
	for (let x = from; x <= to; x += step) marks.push(`M${x + lean} ${top(x).toFixed(1)}L${x} ${bottom(x).toFixed(1)}`);
	return marks.join('');
};

const sail = (turn: number) => {
	const spin = (x: number, y: number) =>
		`${(x * Math.cos(turn) - y * Math.sin(turn)).toFixed(1)} ${(-23 + x * Math.sin(turn) + y * Math.cos(turn)).toFixed(1)}`;
	const frame = `M${spin(0, 0)}L${spin(0, -19)}M${spin(0, -5)}L${spin(5, -5)}L${spin(5, -19)}L${spin(0, -19)}Z`;
	const slats = [-8, -11, -14, -17].map((y) => `M${spin(0, y)}L${spin(5, y)}`).join('');
	const cloth = `M${spin(0, -5)}L${spin(5, -5)}L${spin(5, -19)}L${spin(0, -19)}Z`;
	return { frame, slats, cloth };
};
const sails = [0.6, 0.6 + Math.PI / 2, 0.6 + Math.PI, 0.6 + Math.PI * 1.5].map(sail);

const ground = (reach: number) =>
	`M${-reach} 1Q${-reach / 2} -0.4 0 1T${reach} 0.6M${-reach * 0.6} 3.4L${reach * 0.2} 3.2M${reach * 0.4} 3.4L${reach * 1.1} 3`;

export const pursuits = {
	education: {
		name: 'Education',
		color: '#2b5878',
		dash: [],
		drawing: {
			body: 'M-23 0L-23 -12L-13 -12L-13 -15L0 -20L13 -15L13 -12L23 -12L23 0ZM-9 -17L-9 -22L9 -22L9 -17Z',
			wash: 'M-9 -22C-9 -29 -5 -33 0 -33C5 -33 9 -29 9 -22ZM-24 -12L-21 -15L-13 -15L-13 -12ZM24 -12L21 -15L13 -15L13 -12Z',
			lines: `M-25 0L25 0M-13 -15L13 -15M-13 -13L13 -13M-13 -2L13 -2M-11 -13L-11 -2M-6.5 -13L-6.5 -2M-2 -13L-2 -2M2 -13L2 -2M6.5 -13L6.5 -2M11 -13L11 -2M-13 -12L-13 0M13 -12L13 0M-2 -33L-2 -36L0 -38L2 -36L2 -33M0 -38L0 -43M-1.8 -41L1.8 -41M-19.5 -9L-19.5 -4M-16.5 -9L-16.5 -4M16.5 -9L16.5 -4M19.5 -9L19.5 -4M-4 -32.4Q-5.5 -28 -5 -22M0 -33L0 -22M4 -32.4Q5.5 -28 5 -22${ground(30)}`,
			hatching: `${strokes(14, 23, 1.5, () => -12, () => 0)}${strokes(3.5, 8.5, 1.2, (x) => -33 + (x * x) / 9, () => -17)}${strokes(2.5, 6, 1, () => -13, () => -2)}${strokes(7.5, 10.5, 1, () => -13, () => -2)}`,
		},
	},
	internship: {
		name: 'Internships',
		color: '#626b1c',
		dash: [1, 8],
		drawing: {
			body: 'M-10 0L-6 -23L6 -23L10 0Z',
			wash: `M-7 -22Q-6 -29 0 -31Q6 -29 7 -22Z${sails.map(({ cloth }) => cloth).join('')}`,
			lines: `${sails.map(({ frame }) => frame).join('')}M-3 0L-3 -6Q0 -9.5 3 -6L3 0M-1.5 -13L-1.5 -17L1.5 -17L1.5 -13ZM-11 0L11 0M-8 -11Q0 -9.5 8 -11M-17 0L-17 -4M-21 -5Q-22 -9 -18.5 -9.5Q-17 -13 -14.5 -10Q-11.5 -8 -13 -4.5Q-17 -2.5 -21 -5${ground(24)}`,
			hatching: `${sails.map(({ slats }) => slats).join('')}${strokes(3.5, 9, 1.3, (x) => (x > 6 ? -23 + (x - 6) * 5.75 : -23), () => 0, -0.6)}M-17 -5L-15 -9M-15 -4.5L-13.5 -8M-19 -4.5L-17.5 -7`,
		},
	},
	work: {
		name: 'Work',
		color: '#6a3167',
		dash: [18, 7, 1, 7],
		drawing: {
			body: 'M-7 0L-7 -26L7 -26L7 0ZM-16 0L-16 -15L-8 -15L-8 0ZM9 0L9 -18L16 -18L16 0ZM-25 0L-25 -13L-18 -13L-18 0ZM18 0L18 -13L25 -13L25 0ZM-20 0L-20 -9L20 -9L20 0Z',
			wash: 'M-9 -26L0 -40L9 -26ZM-17.5 -15L-12 -23L-6.8 -15ZM7.5 -18L12.5 -27L17.5 -18ZM-26.5 -13L-21.5 -21L-16.5 -13ZM16.5 -13L21.5 -21L26.5 -13Z',
			lines: `M0 -40L0 -47L6 -45.5L0 -44M-21.5 -21L-21.5 -25L-18 -24L-21.5 -23M21.5 -21L21.5 -25L25 -24L21.5 -23M-18 -9L-18 -11L-15 -11L-15 -9M-11 -9L-11 -11L-8 -11L-8 -9M-4 -9L-4 -11L-1 -11L-1 -9M4 -9L4 -11L7 -11L7 -9M11 -9L11 -11L14 -11L14 -9M-4 0L-4 -4Q0 -8 4 -4L4 0M-2 -16L-2 -20M2 -16L2 -20M-13 -12.5L-13 -14M12.5 -13L12.5 -15M-21.5 -6L-21.5 -9M21.5 -6L21.5 -9M-27 0L27 0${ground(31)}`,
			hatching: `${strokes(22.5, 24.8, 1.1, () => -13, () => 0)}${strokes(3.2, 6.8, 1.1, () => -26, () => -11)}${strokes(13.5, 15.8, 1.1, () => -18, () => -9)}${strokes(6, 18, 1.5, () => -6, () => 0, 1)}${strokes(2, 8, 1.4, (x) => -40 + x * 1.56, () => -26)}${strokes(22.5, 25.5, 1.2, (x) => -21 + (x - 21.5) * 1.6, () => -13)}M-2 0L-2 -5M0 0L0 -6M2 0L2 -5`,
		},
	},
	nomad: {
		name: 'Nomad years',
		color: '#a63a24',
		dash: [11, 7],
		drawing: {
			body: 'M-15 -15Q-17 -5 -25 0L-6 0Q-13 -5 -15 -15ZM4 -27Q1 -10 -11 0L19 0Q7 -10 4 -27Z',
			wash: 'M4 -27Q1 -10 -11 0L-2 0Q3 -10 4 -27ZM4 -27Q6 -10 11 0L19 0Q7 -10 4 -27ZM-15 -15Q-17 -5 -25 0L-18 0Q-15 -6 -15 -15Z',
			lines: `M4 -27L4 -35L10 -33L4 -31M-15 -15L-15 -20L-11 -18.7L-15 -17.5M4 -20L1 0M4 -20L8 0M-15 -10L-16 0M-15 -10L-13 0M-11 0L-14 2M19 0L22 2M-25 0L-28 1.5${ground(29)}`,
			hatching: `${strokes(8, 17.5, 1.5, (x) => -22 + Math.sqrt(x - 4) * 5.4, () => 0, -0.8)}M2 -1L4 -17M3.5 -1L4.2 -15M5 -1L4.6 -13M6.5 -1L5 -11M-11.5 -5L-10.5 0M-13 -8L-12 0M-9.5 -2.5L-8.5 0`,
		},
	},
} satisfies Record<string, { name: string; color: string; dash: number[]; drawing: Drawing }>;

export type Pursuit = keyof typeof pursuits;
