/* A post author. Made once under "Authors", then picked on each post. The site shows name, role and photo under the post title. */
import { defineField, defineType } from "sanity";

export const author = defineType({
  name: "author",
  title: "Author",
  type: "document",
  fields: [
    defineField({ name: "name", type: "string", validation: (r) => r.required() }),
    defineField({ name: "role", type: "string", title: "Role", description: "Optional, e.g. Security Researcher." }),
    defineField({
      name: "photo",
      type: "image",
      title: "Photo",
      description: "Optional. Square works best; shown small and round.",
      options: { hotspot: true },
    }),
    defineField({ name: "url", type: "url", title: "Profile link", description: "Optional. LinkedIn, X or a personal site; the name links to it." }),
  ],
  preview: { select: { title: "name", subtitle: "role", media: "photo" } },
});
