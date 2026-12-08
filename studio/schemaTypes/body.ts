/* The post body: rich text plus five blocks with their own look on the site.
   The website turns these into HTML in src/lib/portable-text.ts; a block type added here needs a case there too. */
import { defineArrayMember, defineField, defineType } from "sanity";
import { FIGURES } from "./figures";

/* rich text for paragraphs, headings and lists. On the site every Heading 2 starts a numbered section and goes in the contents list. */
const text = (headings: boolean) =>
  defineArrayMember({
    type: "block",
    styles: [
      { title: "Paragraph", value: "normal" },
      ...(headings
        ? [
            { title: "Section heading (numbered, in contents)", value: "h2" },
            { title: "Sub-heading", value: "h3" },
            { title: "Small heading", value: "h4" },
          ]
        : [{ title: "Heading", value: "h4" }]),
      { title: "Quote", value: "blockquote" },
    ],
    lists: [
      { title: "Bullets", value: "bullet" },
      { title: "Numbers", value: "number" },
    ],
    marks: {
      decorators: [
        { title: "Bold", value: "strong" },
        { title: "Italic", value: "em" },
        { title: "Code", value: "code" },
      ],
      annotations: [
        {
          name: "link",
          type: "object",
          title: "Link",
          fields: [
            defineField({
              name: "href",
              type: "url",
              title: "URL",
              validation: (r) => r.required().uri({ scheme: ["http", "https", "mailto"], allowRelative: true }),
            }),
          ],
        },
      ],
    },
  });

/* a one-paragraph caption with links; the site puts "Figure N." in front of it */
const caption = defineField({
  name: "caption",
  title: "Caption",
  description: 'The site adds "Figure 1.", "Figure 2." and so on in front. Links are allowed.',
  type: "array",
  of: [{ type: "block", styles: [{ title: "Paragraph", value: "normal" }], lists: [], marks: { decorators: [{ title: "Bold", value: "strong" }, { title: "Italic", value: "em" }], annotations: [{ name: "link", type: "object", title: "Link", fields: [{ name: "href", type: "url", title: "URL" }] }] } }],
});

const plain = (blocks?: { children?: { text?: string }[] }[]) => (blocks ?? []).map((b) => (b.children ?? []).map((c) => c.text).join("")).join(" ");

const image = defineArrayMember({
  type: "image",
  title: "Image",
  options: { hotspot: true },
  fields: [
    defineField({ name: "alt", type: "string", title: "Alt text", description: "What the image shows, for screen readers.", validation: (r) => r.required() }),
    caption,
  ],
  preview: { select: { media: "asset", alt: "alt", caption: "caption" }, prepare: ({ media, alt, caption }) => ({ title: plain(caption) || alt || "Image", subtitle: "Image", media }) },
});

const figure = defineArrayMember({
  name: "figure",
  type: "object",
  title: "Figure (drawn in code)",
  fields: [
    defineField({ name: "name", type: "string", title: "Figure", options: { list: FIGURES }, validation: (r) => r.required() }),
    caption,
  ],
  preview: {
    select: { name: "name", caption: "caption" },
    prepare: ({ name, caption }) => ({ title: FIGURES.find((f) => f.value === name)?.title ?? "Pick a figure", subtitle: plain(caption) || "Figure" }),
  },
});

const code = defineArrayMember({
  name: "codeBlock",
  type: "object",
  title: "Code",
  fields: [
    defineField({
      name: "language",
      type: "string",
      title: "Language",
      initialValue: "text",
      options: { list: ["text", "c", "bash", "shell", "diff", "python", "javascript", "typescript", "json", "yaml", "rust", "go"] },
    }),
    defineField({ name: "code", type: "text", title: "Code", rows: 12 }),
  ],
  preview: { select: { language: "language", code: "code" }, prepare: ({ language, code }) => ({ title: (code ?? "").split("\n")[0] || "Code", subtitle: `Code · ${language ?? "text"}` }) },
});

const inShort = defineArrayMember({
  name: "inShort",
  type: "object",
  title: '"In short" box',
  fields: [
    defineField({ name: "title", type: "string", title: "Heading", initialValue: "In short" }),
    defineField({ name: "items", type: "array", title: "Points", of: [{ type: "text", rows: 2 }], validation: (r) => r.min(1) }),
  ],
  preview: { select: { title: "title", items: "items" }, prepare: ({ title, items }) => ({ title: title || "In short", subtitle: `${(items ?? []).length} points` }) },
});

const foldOut = defineArrayMember({
  name: "foldOut",
  type: "object",
  title: "Fold-out section",
  description: 'A closed box the reader opens with "click to read more".',
  fields: [
    defineField({ name: "summary", type: "string", title: "Title on the closed box", validation: (r) => r.required() }),
    defineField({ name: "body", type: "array", title: "Inside the box", of: [text(false), image, figure, code] }),
  ],
  preview: { select: { title: "summary" }, prepare: ({ title }) => ({ title: title || "Fold-out section", subtitle: "Fold-out section" }) },
});

export const body = defineType({
  name: "body",
  title: "Body",
  type: "array",
  of: [text(true), image, figure, inShort, foldOut, code],
});
