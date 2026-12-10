/* Prescera Studio: where blog posts and the About page's team are edited. Publishing rebuilds the website (a Sanity webhook calls a Vercel deploy hook).
   Run it on your machine with `npm run dev` (http://localhost:3333), or open the hosted copy at https://prescera.sanity.studio. */
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./schemaTypes";

export default defineConfig({
  name: "default",
  title: "Prescera",
  projectId: "qdobji4t",
  dataset: "production",
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("Content")
          .items([
            S.listItem()
              .title("Blog posts")
              .schemaType("post")
              .child(S.documentTypeList("post").title("Blog posts").defaultOrdering([{ field: "date", direction: "desc" }])),
            S.listItem()
              .title("Team")
              .schemaType("teamMember")
              .child(S.documentTypeList("teamMember").title("Team").defaultOrdering([{ field: "order", direction: "asc" }, { field: "name", direction: "asc" }])),
          ]),
    }),
    /* a query playground for developers (the "Vision" tab) */
    visionTool(),
  ],
  schema: { types: schemaTypes },
});
