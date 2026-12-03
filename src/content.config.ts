/* Content collections, edited by hand or through Pages CMS (see .pages.yml).
   - blog: one Markdown file per post in src/content/blog/.
   - team: one Markdown file per person in src/content/team/. Photos live in src/assets/team/ and are optimised at build. */
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { TEAM_GROUPS, BLOG_CATEGORIES, BLOG_ART } from "./data/site";

const team = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/team" }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      /* leave empty until the title is confirmed */
      role: z.string().default(""),
      /* kept for the CMS; the page shows one grid in `order` */
      group: z.enum(TEAM_GROUPS).default("Research"),
      /* lower numbers show first in the team grid */
      order: z.number().default(100),
      /* short bio on the card (three lines show); the body is the full bio in the "Read more" popup.
         Leave empty to use the body on the card too. */
      summary: z.string().default(""),
      photo: image().optional(),
      linkedin: z.string().url().optional().or(z.literal("")),
      scholar: z.string().url().optional().or(z.literal("")),
      /* any other profile (university page, personal site) */
      website: z.string().url().optional().or(z.literal("")),
      x: z.string().url().optional().or(z.literal("")),
      /* drafts show in `npm run dev` only, never on the live site */
      draft: z.boolean().default(false),
    }),
});

/* blog: one Markdown file per post in src/content/blog/. The file name is the address: bluetooth-bug-linux-kernel.md → /blog/bluetooth-bug-linux-kernel.
   Raw HTML is allowed in the body for figures, notes and equations (bluetooth-bug-linux-kernel.md has inline SVG figures; report-001.md, in the git history, had every block the original design has). */
const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: ({ image }) => z.object({
    title: z.string(),
    /* one line under the title on cards, and the page's meta description */
    description: z.string(),
    date: z.coerce.date(),
    category: z.enum(Object.keys(BLOG_CATEGORIES) as [keyof typeof BLOG_CATEGORIES, ...(keyof typeof BLOG_CATEGORIES)[]]),
    /* optional series label shown in the byline, e.g. "Report 001" */
    label: z.string().optional(),
    /* the abstract under the title on the post page; falls back to the description */
    abstract: z.string().optional(),
    /* minutes; worked out from the word count when left empty */
    readTime: z.number().optional(),
    art: z.enum(BLOG_ART).default("attack6"),
    /* optional cover picture (in src/assets/blog/): shown on the card instead of the drawing, and at the top of the post */
    cover: image().optional(),
    coverAlt: z.string().default(""),
    /* pin to the big card at the top of the listing (otherwise the newest post is used) */
    featured: z.boolean().default(false),
    /* key facts in the box beside the title, e.g. Network: Nilgiri */
    facts: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    /* load MathJax for $...$ and $$...$$ equations */
    math: z.boolean().default(false),
    /* show the "Cite this" block at the end */
    cite: z.boolean().default(false),
    /* the text in the "Request early access" box at the end of the post; leave empty for the general text */
    ctaText: z.string().default(""),
    /* listed on the blog with a "Coming soon" tag, but no page yet (the post isn't written) */
    soon: z.boolean().default(false),
    /* drafts show in `npm run dev` only, never on the live site */
    draft: z.boolean().default(false),
  }),
});

export const collections = { team, blog };
