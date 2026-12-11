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

export interface City {
	place: string;
	coordinates: [longitude: number, latitude: number];
}

export interface Port {
	place: string;
	when?: string;
	story?: string;
	territory?: string;
	country?: string;
	coordinates: [longitude: number, latitude: number];
	cities?: City[];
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

const city = (place: string, longitude: number, latitude: number): City => ({ place, coordinates: [longitude, latitude] });
const visit = (place: string, ...cities: [City, ...City[]]): Port => ({ place, coordinates: cities[0].coordinates, cities });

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
			visit('Mexico', city('Mexico City', -99.13, 19.43)),
			visit('Spain', city('Madrid', -3.7, 40.42), city('Barcelona', 2.17, 41.39)),
			visit('France', city('Paris', 2.35, 48.86)),
			visit('Sweden', city('Stockholm', 18.07, 59.33)),
			visit('Denmark', city('Copenhagen', 12.57, 55.68)),
			visit('Switzerland', city('Interlaken', 7.86, 46.69)),
			visit('Turkey', city('Istanbul', 28.98, 41.01), city('Cappadocia', 34.83, 38.64)),
			visit('Greece', city('Athens', 23.73, 37.98), city('Eretria', 23.79, 38.39)),
			visit('Romania', city('Bucharest', 26.1, 44.43), city('Bran', 25.37, 45.52)),
			visit('Portugal', city('Lisbon', -9.14, 38.72), city('Cascais', -9.42, 38.7)),
			visit('South Africa', city('Cape Town', 18.42, -33.92)),
			visit('Nigeria', city('Lagos', 3.38, 6.52)),
			visit('Italy', city('Rome', 12.5, 41.9)),
			visit('United Kingdom', city('London', -0.13, 51.51), city('Warwick', -1.59, 52.28)),
			visit(
				'Brazil',
				city('Rio de Janeiro', -43.17, -22.91),
				city('São Paulo', -46.63, -23.55),
				city('Florianópolis', -48.55, -27.6),
			),
			visit('Argentina', city('Buenos Aires', -58.38, -34.6)),
			visit(
				'India',
				city('Mumbai', 72.88, 19.08),
				city('Jaipur', 75.79, 26.91),
				city('Goa', 73.83, 15.49),
			),
			visit('Canada', city('Toronto', -79.38, 43.65)),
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
			visit(
				'Morocco',
				city('Marrakesh', -7.99, 31.63),
				city('Essaouira', -9.77, 31.51),
				city('Casablanca', -7.59, 33.57),
				city('Rabat', -6.84, 34.02),
				city('Fes', -5, 34.03),
			),
			visit(
				'India',
				city('Delhi', 77.21, 28.61),
				city('Rudrapur', 79.4, 28.98),
				city('Mumbai', 72.88, 19.08),
				city('Indore', 75.86, 22.72),
				city('Pune', 73.86, 18.52),
				city('Vadodara', 73.18, 22.31),
				city('Surat', 72.83, 21.17),
				city('Hyderabad', 78.49, 17.39),
				city('Chennai', 80.27, 13.08),
			),
			visit('Portugal', city('Lisbon', -9.14, 38.72), city('Cascais', -9.42, 38.7)),
			visit('United Kingdom', city('London', -0.13, 51.51)),
			visit('Mexico', city('Mexico City', -99.13, 19.43), city('Puerto Vallarta', -105.23, 20.65)),
			visit(
				'Spain',
				city('Barcelona', 2.17, 41.39),
				city('La Bisbal d’Empordà', 3.04, 41.96),
				city('Peñíscola', 0.41, 40.36),
				city('Valencia', -0.38, 39.47),
				city('Palma', 2.65, 39.57),
				city('Alcúdia', 3.12, 39.85),
				city('Ciutadella', 3.84, 40),
				city('Maó', 4.26, 39.89),
			),
			visit('Indonesia', city('Canggu', 115.13, -8.65), city('Nusa Penida', 115.54, -8.73)),
			{ ...visit('UAE', city('Dubai', 55.27, 25.2)), territory: 'United Arab Emirates' },
			visit('Thailand', city('Bangkok', 100.52, 13.75)),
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
