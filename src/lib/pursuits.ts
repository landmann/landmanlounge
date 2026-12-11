export const pursuits = {
	education: { name: 'Education', color: '#2b5878', dash: [] },
	internship: { name: 'Internships', color: '#626b1c', dash: [1, 8] },
	work: { name: 'Work', color: '#6a3167', dash: [18, 7, 1, 7] },
	nomad: { name: 'Nomad years', color: '#a63a24', dash: [11, 7] },
} satisfies Record<string, { name: string; color: string; dash: number[] }>;

export type Pursuit = keyof typeof pursuits;
