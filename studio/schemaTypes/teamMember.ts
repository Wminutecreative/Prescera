/* A person on the About page's team grid. The same people are picked as blog post authors;
   an author's name on a post links to their card on the About page. The fields match the team collection in src/content.config.ts. */
import { defineField, defineType } from "sanity";

/* keep in sync with TEAM_GROUPS in src/data/site.ts */
const GROUPS = ["Founders", "Board of Directors", "Technical Advisory Board", "Research", "Leadership", "Advisors"];

export const teamMember = defineType({
  name: "teamMember",
  title: "Team member",
  type: "document",
  fields: [
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "slug",
      type: "slug",
      title: "Link name",
      description: "Used for links to this person's card, e.g. /about#team-swastika-yadav. Click Generate.",
      options: { source: "name", maxLength: 60 },
      validation: (r) => r.required(),
    }),
    defineField({ name: "role", type: "string", title: "Role / title", description: "Leave empty until the title is confirmed." }),
    defineField({ name: "photo", type: "image", title: "Photo", description: "Portrait or square, at least 800 px wide.", options: { hotspot: true } }),
    defineField({ name: "group", type: "string", options: { list: GROUPS }, initialValue: "Research", validation: (r) => r.required() }),
    defineField({ name: "order", type: "number", title: "Order on the page (lower first)", initialValue: 100 }),
    defineField({
      name: "summary",
      type: "text",
      rows: 4,
      title: "Card bio",
      description: "Short; three lines show on the card. Leave empty to use the full bio.",
    }),
    defineField({
      name: "bio",
      type: "array",
      title: "Full bio",
      description: 'Shown in the "Read more" popup.',
      of: [{
        type: "block",
        styles: [{ title: "Paragraph", value: "normal" }],
        lists: [{ title: "Bullets", value: "bullet" }],
        marks: {
          decorators: [{ title: "Bold", value: "strong" }, { title: "Italic", value: "em" }],
          annotations: [{ name: "link", type: "object", title: "Link", fields: [{ name: "href", type: "url", title: "URL" }] }],
        },
      }],
    }),
    defineField({ name: "linkedin", type: "url", title: "LinkedIn URL" }),
    defineField({ name: "scholar", type: "url", title: "Google Scholar URL" }),
    defineField({ name: "website", type: "url", title: "Other profile URL (GitHub or website)" }),
    defineField({ name: "x", type: "url", title: "X (Twitter) URL" }),
    defineField({
      name: "show",
      type: "string",
      title: "Where to show this person",
      description: "Press Publish after changing this. Hidden people can still be post authors; their name only links where their card shows.",
      options: {
        list: [
          { value: "live", title: "Live and dev sites" },
          { value: "dev", title: "Dev site only (prescera-dev.vercel.app)" },
          { value: "none", title: "Hidden everywhere" },
        ],
        layout: "radio",
      },
      initialValue: "live",
    }),
    /* the old on/off switch; still read by the website when "Where to show this person" is empty */
    defineField({ name: "hidden", type: "boolean", title: "Hide from the live site (old)", hidden: true }),
  ],
  orderings: [{ title: "Order on the page", name: "order", by: [{ field: "order", direction: "asc" }, { field: "name", direction: "asc" }] }],
  preview: {
    select: { title: "name", role: "role", group: "group", hidden: "hidden", show: "show", media: "photo" },
    prepare: ({ title, role, group, hidden, show, media }) => { const s = show ?? (hidden ? "none" : "live"); return { title: s === "dev" ? `${title} (dev only)` : s === "none" ? `${title} (hidden)` : title, subtitle: [role, group].filter(Boolean).join(" · "), media }; },
  },
});
