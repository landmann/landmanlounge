import type { Pursuit } from './pursuits';

export interface Stop {
	kind: 'stop';
	id: string;
	pursuit: Pursuit;
	place: string;
	when: string;
	coordinates: [longitude: number, latitude: number];
	story: string[];
	panel: 'left' | 'right';
	label?: 'left' | 'right';
	photo: { subject: string; author: string; license: string; source: string };
}

export interface Port {
	place: string;
	when?: string;
	story?: string;
	coordinates: [longitude: number, latitude: number];
}

export interface Voyage {
	kind: 'voyage';
	id: string;
	pursuit: Pursuit;
	place: string;
	when: string;
	story: string[];
	ports: Port[];
}

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const journey: (Stop | Voyage)[] = [
	{
		kind: 'stop',
		id: 'lima',
		pursuit: 'education',
		place: 'Lima',
		when: 'Where it starts',
		coordinates: [-77.04, -12.05],
		story: [
			'I grew up in Lima, Peru, bouncing around a lot of schools, often from different social classes.',
			'For an extrovert, that was training. I learned to put myself in other people’s shoes and truly connect.',
		],
		panel: 'left',
		photo: {
			subject: 'Miraflores coast, Lima',
			author: 'Municipalidad de Miraflores',
			license: 'CC BY 2.0',
			source: commons('Vista_a%C3%A9rea_del_malec%C3%B3n_de_Miraflores_2017.jpg'),
		},
	},
	{
		kind: 'stop',
		id: 'colorado',
		pursuit: 'education',
		place: 'Colorado',
		when: 'Age 13',
		coordinates: [-104.97, 39.54],
		story: [
			'My parents decided to live the American dream, and we settled in suburban Colorado.',
			'My high school had no computer science class and I didn’t speak English well, so I read about every kind of science I could find.',
			'My first job was Chicken Master at Popeyes. My second was a summer at Google, as a wee noogler.',
		],
		panel: 'right',
		photo: {
			subject: 'The Flatirons, Colorado',
			author: 'joiseyshowaa',
			license: 'CC BY-SA 2.0',
			source: commons('2_Flatirons_from_the_Chautauqua_(4208842555).jpg'),
		},
	},
	{
		kind: 'stop',
		id: 'cambridge',
		pursuit: 'education',
		place: 'Cambridge',
		when: '2011 to 2018',
		coordinates: [-71.09, 42.36],
		story: [
			'I went to MIT to study biology and win a Nobel Prize. Two years in, I didn’t feel like I was getting smarter.',
			'So I threw away my life’s plans and switched to computer science, with a master’s in machine learning along the way.',
		],
		panel: 'left',
		photo: {
			subject: 'The Great Dome, MIT',
			author: 'Beyond My Ken',
			license: 'CC BY-SA 4.0',
			source: commons('2017_Maclaurin_Buildings_(MIT_Building_10)_and_Great_Dome.jpg'),
		},
	},
	{
		kind: 'voyage',
		id: 'internships',
		pursuit: 'internship',
		place: 'Summers abroad',
		when: '2012 to 2018',
		story: [],
		ports: [
			{
				place: 'Uttarakhand',
				when: '2012',
				story: 'I lived in a Himalayan village, eight hours by car from the train station. I went vegetarian, learned some Hindi and spent some of the best months of my life.',
				coordinates: [79.6, 29.8],
			},
			{
				place: 'Lusaka',
				when: '2013',
				story: 'I built a portable spirulina farm for a community health group in Zambia.',
				coordinates: [28.28, -15.41],
			},
			{
				place: 'Karmiel',
				when: '2013',
				story: 'I pushed and pulled stem cells around until they decided to become muscle.',
				coordinates: [35.3, 32.92],
			},
			{
				place: 'Tokyo',
				when: '2017',
				story: 'I spent three wonderful months doing AI research for trading volatility.',
				coordinates: [139.69, 35.68],
			},
			{
				place: 'Cupertino',
				when: '2018',
				story: 'I built a piece of Siri at Apple. Not the one that says “I’m sorry, I didn’t catch that.”',
				coordinates: [-122.03, 37.32],
			},
			{
				place: 'Guangzhou',
				when: '2018',
				story: 'I moved bits around for self-driving cars at WeRide.',
				coordinates: [113.26, 23.13],
			},
		],
	},
	{
		kind: 'stop',
		id: 'hong-kong',
		pursuit: 'work',
		place: 'Hong Kong',
		when: '2018 to 2022',
		coordinates: [114.17, 22.3],
		story: [
			'I spent three and a half years as a quant at Shell Street Labs and BFAM Partners, trynna make some money.',
			'Then I met Adriana. I told her an idea for a product, and the next day she had found the manufacturer, built a website and run some ads. We’ve been building together ever since.',
		],
		panel: 'right',
		photo: {
			subject: 'Hong Kong from Victoria Gap',
			author: 'Daniel Case',
			license: 'CC BY-SA 3.0',
			source: commons('Kowloon,_Victoria_Harbour_and_Hong_Kong_from_Victoria_Gap.jpg'),
		},
	},
	{
		kind: 'voyage',
		id: 'nomads',
		pursuit: 'nomad',
		place: 'Here and there',
		when: '2023 to 2024',
		story: [
			'Adriana and I started Try it on, an AI photography company, at the cusp of the AI boom. It made seven figures in five months.',
			'We built it on the road. A lot of work, and a whole lot of fun.',
		],
		ports: [
			{ place: 'Mexico', coordinates: [-99.1, 19.4] },
			{ place: 'Spain', coordinates: [-3.7, 40.4] },
			{ place: 'France', coordinates: [2.3, 47.5] },
			{ place: 'Sweden', coordinates: [16.5, 59.3] },
			{ place: 'Denmark', coordinates: [10.5, 56] },
			{ place: 'Switzerland', coordinates: [8.2, 46.8] },
			{ place: 'Turkey', coordinates: [31, 39.5] },
			{ place: 'Greece', coordinates: [23.7, 38] },
			{ place: 'Romania', coordinates: [25.5, 45.5] },
			{ place: 'Portugal', coordinates: [-8.6, 39.5] },
			{ place: 'South Africa', coordinates: [22, -32] },
			{ place: 'Nigeria', coordinates: [5.5, 8] },
			{ place: 'Italy', coordinates: [12.5, 42.5] },
			{ place: 'United Kingdom', coordinates: [-1.5, 52.5] },
			{ place: 'Brazil', coordinates: [-46, -18] },
			{ place: 'Argentina', coordinates: [-60, -34.6] },
			{ place: 'India', coordinates: [77.2, 22] },
			{ place: 'Canada', coordinates: [-79.4, 45] },
		],
	},
	{
		kind: 'stop',
		id: 'san-francisco',
		pursuit: 'work',
		place: 'San Francisco',
		label: 'left',
		when: '2024',
		coordinates: [-122.42, 37.77],
		story: [
			'We spent four months on Telegraph Hill, where nobody cares about your previous life.',
			'They care about what you’re doing now, and how you can help each other. We left once, for Burning Man.',
		],
		panel: 'right',
		photo: {
			subject: 'Golden Gate Bridge',
			author: 'Frank Schulenburg',
			license: 'CC BY-SA 4.0',
			source: commons('Golden_Gate_Bridge_as_seen_from_Battery_East.jpg'),
		},
	},
	{
		kind: 'voyage',
		id: 'wanderers',
		pursuit: 'nomad',
		place: 'Still wandering',
		when: '2024 to 2026',
		story: [
			'Two dozen places so far, and counting.',
		],
		ports: [
			{ place: 'Morocco', coordinates: [-7, 32] },
			{ place: 'India', coordinates: [77.2, 22] },
			{ place: 'Portugal', coordinates: [-8.6, 39.5] },
			{ place: 'United Kingdom', coordinates: [-1.5, 52.5] },
			{ place: 'Mexico', coordinates: [-99.1, 19.4] },
			{ place: 'Spain', coordinates: [-3.7, 40.4] },
			{ place: 'Indonesia', coordinates: [112, -7.5] },
			{ place: 'UAE', coordinates: [54.8, 24.5] },
			{ place: 'Thailand', coordinates: [100.6, 14.5] },
		],
	},
	{
		kind: 'stop',
		id: 'bengaluru',
		pursuit: 'work',
		place: 'Bengaluru',
		when: 'Today',
		coordinates: [77.59, 12.97],
		story: ['You are here, and so am I. I’m building GiGi Energy and Try it on.'],
		panel: 'left',
		photo: {
			subject: 'Vidhana Soudha, Bengaluru',
			author: 'Moheen Reeyad',
			license: 'CC BY-SA 4.0',
			source: commons('Vidhana_Soudha,_front_(01).jpg'),
		},
	},
];
