import type { Pursuit } from './pursuits';

export interface Stop {
	kind: 'stop';
	id: string;
	pursuit: Pursuit;
	place: string;
	country: string;
	when?: string;
	territory: string;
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
	territory?: string;
	country?: string;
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
		country: 'Peru',
		territory: 'Peru',
		coordinates: [-77.04, -12.05],
		story: [
			'I grew up in Lima, Peru, where I bounced around a lot of schools, often from different social classes.',
			'As an extrovert myself, this cultivated in me an appreciation and skill for understanding other people at a deeper level - putting myself in their shoes and trying to truly connect.',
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
		country: 'United States',
		territory: 'Colorado',
		when: 'Age 13',
		coordinates: [-104.97, 39.54],
		story: [
			'When I was 13, my parents decided to live the American dream and move to the US, where we settled in suburban Colorado.',
			'Because I didn’t speak English well and lived in a homogeneously white American suburbia, I spent the majority of my time voraciously reading about all kinds of science in magazines and the internet.',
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
		country: 'United States',
		territory: 'Massachusetts',
		when: '2011 to 2018',
		coordinates: [-71.09, 42.36],
		story: [
			'This led me to attend MIT, where I first studied biology in hopes of some day earning a Nobel Prize. Two years in and I just didn’t feel like I was getting smarter. Sure, I was learning how our biology works, but I wasn’t learning how to better problem solve - something I could observe in my math and computer science friends.',
			'So I threw away all my life’s plans - incredibly scary to an OCD individual - and switched to computer science, getting a Masters along the way.',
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
		place: 'Internships',
		when: '2012 to 2018',
		story: [],
		ports: [
			{
				place: 'Uttarakhand',
				country: 'India',
				territory: 'India',
				when: '2012',
				story: 'Spent one of the best three months of my life living in a remote village eight hours away by car from a train station four hours away from Delhi. Went vegetarian for three months (first non-veg meal was at a sacrificial lamb ritual) and learnt some basic Hindi along the way.',
				coordinates: [79.6, 29.8],
			},
			{
				place: 'Lusaka',
				country: 'Zambia',
				territory: 'Zambia',
				when: '2013',
				story: 'Built a sustainable and portable spirulina farm for a local health community in the Linda compound, outside Lusaka.',
				coordinates: [28.28, -15.41],
			},
			{
				place: 'Karmiel',
				country: 'Israel',
				territory: 'Israel',
				when: '2013',
				story: 'Most stem cells have a magical property where you can nag them to death by pulling and pushing them around, and they might decide to become a specific type of muscle cell. This process is called mechanotransduction, and it’s what I researched in the holy land.',
				coordinates: [35.3, 32.92],
			},
			{
				place: 'Tokyo',
				country: 'Japan',
				territory: 'Japan',
				when: '2017',
				story: 'Spent three wonderful months in the other holy land, where I did some AI research for trading equity volatility.',
				coordinates: [139.69, 35.68],
			},
			{
				place: 'Cupertino',
				country: 'United States',
				territory: 'California',
				when: '2018',
				story: 'Developed an NLP component for a specific part of the Siri pipeline (no, not the one that says “I’m sorry, I didn’t catch that”).',
				coordinates: [-122.03, 37.32],
			},
			{
				place: 'Guangzhou',
				country: 'China',
				territory: 'China',
				when: '2018',
				story: 'Moving bits around at WeRide.ai.',
				coordinates: [113.26, 23.13],
			},
		],
	},
	{
		kind: 'stop',
		id: 'hong-kong',
		pursuit: 'work',
		place: 'Hong Kong',
		country: 'China',
		territory: 'Hong Kong',
		when: '2018 to 2022',
		coordinates: [114.17, 22.3],
		story: [
			'I got my first job as a financial quant in Hong Kong, where I worked for three years. The job was very challenging yet deeply enriching as I got to work with some of the brightest minds I know.',
			'When I met Adriana, I was fascinated by the way she got stuff done AND shamelessly promoted her work. Within two weeks of meeting, I told her an idea for a dropshipping product and the next day she had found the manufacturer, created a website, and ran some ads!',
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
			'Try it on: an AI Photography company started at the cusp of the AI boom (7 digits in 5 months).',
			'Built while digital nomading. A lot of work, and a whole lot of fun!',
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
		country: 'United States',
		territory: 'California',
		label: 'left',
		when: '2024',
		coordinates: [-122.42, 37.77],
		story: [
			'Nobody cares about your previous life. They care about what you’re doing now, and how they can help you or you can help them.',
			'The side effects are that you’re A LOT more plugged in to your work.',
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
		place: 'Digital nomad',
		when: '2024 to 2026',
		story: [
		],
		ports: [
			{ place: 'Morocco', coordinates: [-7, 32] },
			{ place: 'India', coordinates: [77.2, 22] },
			{ place: 'Portugal', coordinates: [-8.6, 39.5] },
			{ place: 'United Kingdom', coordinates: [-1.5, 52.5] },
			{ place: 'Mexico', coordinates: [-99.1, 19.4] },
			{ place: 'Spain', coordinates: [-3.7, 40.4] },
			{ place: 'Indonesia', coordinates: [112, -7.5] },
			{ place: 'UAE', territory: 'United Arab Emirates', coordinates: [54.8, 24.5] },
			{ place: 'Thailand', coordinates: [100.6, 14.5] },
		],
	},
	{
		kind: 'stop',
		id: 'bengaluru',
		pursuit: 'work',
		place: 'Bengaluru',
		country: 'India',
		territory: 'India',
		when: 'Today',
		coordinates: [77.59, 12.97],
		story: [],
		panel: 'left',
		photo: {
			subject: 'Vidhana Soudha, Bengaluru',
			author: 'Moheen Reeyad',
			license: 'CC BY-SA 4.0',
			source: commons('Vidhana_Soudha,_front_(01).jpg'),
		},
	},
];
