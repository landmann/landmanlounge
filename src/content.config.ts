import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const schema = z.object({
	title: z.string(),
	description: z.string(),
	pubDate: z.coerce.date(),
	updatedDate: z.coerce.date().optional(),
	heroImage: z.string().optional(),
});

const posts = (name: string) =>
	defineCollection({ loader: glob({ pattern: '**/*.{md,mdx}', base: `./src/content/${name}` }), schema });

export const collections = { geopolitics: posts('geopolitics'), essays: posts('essays') };
