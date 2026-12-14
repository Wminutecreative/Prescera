/* Content collections.
   - blog: written in Sanity (the Studio is in studio/) and read at build time by src/lib/sanity.ts.
   - team: also edited in Sanity ("Team" in the Studio), read by src/lib/sanity.ts. Photos come from Sanity's image CDN. */
import { defineCollection, z } from "astro:content";
import { sanityPosts, sanityTeam } from "./lib/sanity";
import { TEAM_GROUPS, BLOG_CATEGORIES, BLOG_ART } from "./data/site";

const team = defineCollection({
  loader: sanityTeam(),
  schema: z.object({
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
      photo: z.object({ url: z.string().url(), width: z.number(), height: z.number() }).optional(),
      linkedin: z.string().url().optional().or(z.literal("")),
      scholar: z.string().url().optional().or(z.literal("")),
      /* any other profile (university page, personal site) */
      website: z.string().url().optional().or(z.literal("")),
      x: z.string().url().optional().or(z.literal("")),
      /* "Where to show this person" in Sanity: see teamVisible in src/lib/sanity.ts */
      show: z.enum(["live", "dev", "none"]).default("live"),
    }),
});

/* blog: posts from Sanity. The slug is the address: proof-by-exploit → /blog/proof-by-exploit.
   The fields match the post type in studio/schemaTypes/post.ts; the body arrives as Markdown (src/lib/portable-text.ts). */
const blog = defineCollection({
  loader: sanityPosts(),
  schema: z.object({
    title: z.string(),
    /* one line under the title on cards, and the page's meta description */
    description: z.string(),
    date: z.coerce.date(),
    category: z.enum(Object.keys(BLOG_CATEGORIES) as [keyof typeof BLOG_CATEGORIES, ...(keyof typeof BLOG_CATEGORIES)[]]),
    /* picked from "Team" in Sanity; shown under the title, each linking to their card on the About page */
    authors: z.array(z.object({
      name: z.string(),
      role: z.string().nullish(),
      slug: z.string().nullish(),
      photo: z.string().url().nullish(),
      show: z.enum(["live", "dev", "none"]).nullish(),
    })).default([]),
    /* optional series label shown in the byline, e.g. "Report 001" */
    label: z.string().optional(),
    /* the abstract under the title on the post page; falls back to the description */
    abstract: z.string().optional(),
    /* minutes; worked out from the word count when left empty */
    readTime: z.number().optional(),
    art: z.enum(BLOG_ART).default("attack6"),
    /* optional cover picture on Sanity's image CDN: shown on the card instead of the drawing, and at the top of the post */
    cover: z.object({ url: z.string().url(), width: z.number(), height: z.number() }).optional(),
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
    /* kept for the helpers in src/data/blog.ts; unpublished Sanity drafts never reach the site */
    draft: z.boolean().default(false),
  }),
});

export const collections = { team, blog };
