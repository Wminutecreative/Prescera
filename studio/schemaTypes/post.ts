/* A blog post. The fields match the blog collection in src/content.config.ts in the website repo. */
import { defineField, defineType } from "sanity";

/* keep in sync with BLOG_CATEGORIES and BLOG_ART in src/data/site.ts */
const CATEGORIES = [
  { value: "research", title: "Research" },
  { value: "method", title: "How we test" },
  { value: "defence", title: "Defending networks" },
  { value: "notes", title: "Notes" },
];
const ART = ["attack6", "gauge", "build", "sort", "spread", "hops", "limits"];

export const post = defineType({
  name: "post",
  title: "Blog post",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "card", title: "Card & cover" },
    { name: "extras", title: "Extras" },
  ],
  fields: [
    defineField({
      name: "live",
      type: "boolean",
      title: "Show on live site",
      description: "Off: after Publish, the post shows on the dev site only (prescera-dev.vercel.app). Turn on and Publish again to put it on presceralabs.ai.",
      group: ["content", "card"],
      initialValue: false,
    }),
    defineField({ name: "title", type: "string", group: "content", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      title: "Address",
      description: "The page address: proof-by-exploit → presceralabs.ai/blog/proof-by-exploit. Click Generate to make it from the title.",
      group: "content",
      options: { source: "title", maxLength: 80 },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "authors",
      type: "array",
      title: "Authors",
      description: "Pick one or more people from Team. Shown under the title with their photo; each name links to their card on the About page.",
      group: "content",
      of: [{ type: "reference", to: [{ type: "teamMember" }] }],
      validation: (r) => r.unique(),
    }),
    defineField({ name: "date", type: "date", group: "content", initialValue: () => new Date().toISOString().slice(0, 10), validation: (r) => r.required() }),
    defineField({ name: "category", type: "string", group: "content", options: { list: CATEGORIES, layout: "radio" }, initialValue: "research", validation: (r) => r.required() }),
    defineField({
      name: "description",
      type: "string",
      title: "One-line summary",
      description: "Shown on blog cards and in search results.",
      group: "content",
      validation: (r) => r.required().max(200),
    }),
    defineField({ name: "abstract", type: "text", rows: 3, title: "Abstract under the title", description: "Leave empty to use the one-line summary.", group: "content" }),
    defineField({ name: "body", type: "body", title: "Post", group: "content" }),

    defineField({
      name: "cover",
      type: "image",
      title: "Cover image",
      description: "Optional. Shown on the card and at the top of the post. Without one, the site draws a cover (below).",
      group: "card",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string", title: "Alt text" })],
    }),
    defineField({ name: "art", type: "string", title: "Cover drawing (when there's no cover image)", group: "card", options: { list: ART }, initialValue: "attack6" }),
    defineField({ name: "featured", type: "boolean", title: "Pin as the big card at the top of the blog", group: "card", initialValue: false }),
    defineField({ name: "soon", type: "boolean", title: 'List as "Coming soon" (no page yet)', group: "card", initialValue: false }),

    defineField({ name: "label", type: "string", title: "Series label", description: "Optional, e.g. Report 002.", group: "extras" }),
    defineField({ name: "readTime", type: "number", title: "Minutes to read", description: "Leave empty to work it out from the length.", group: "extras" }),
    defineField({
      name: "facts",
      type: "array",
      title: "Key facts beside the title",
      group: "extras",
      of: [{ type: "object", fields: [{ name: "label", type: "string" }, { name: "value", type: "string" }], preview: { select: { title: "label", subtitle: "value" } } }],
    }),
    defineField({ name: "ctaText", type: "text", rows: 3, title: 'Text in the "Request early access" box at the end', description: "Leave empty for the general text.", group: "extras" }),
    defineField({ name: "math", type: "boolean", title: "Has equations (write them as $...$)", group: "extras", initialValue: false }),
    defineField({ name: "cite", type: "boolean", title: 'Show "Cite this" block', group: "extras", initialValue: false }),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: {
    select: { title: "title", date: "date", category: "category", media: "cover", author: "authors.0.name", live: "live" },
    prepare: ({ title, date, category, media, author, live }) => ({ title, subtitle: [live === false ? "Dev only" : "", date, CATEGORIES.find((c) => c.value === category)?.title, author].filter(Boolean).join(" · "), media }),
  },
});
