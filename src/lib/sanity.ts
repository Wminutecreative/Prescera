/* Blog posts and the team from Sanity (edited in the Studio in studio/). Read at build time over Sanity's public API: the dataset is public,
   so no token is needed, and only published posts come back (drafts stay private in Sanity).
   Publishing a post calls a Vercel deploy hook, which rebuilds the site with it. */
import type { Loader } from "astro/loaders";
import { toMarkdown, type Block } from "./portable-text";

/* not secrets: both show in every image URL. Set them in Vercel only to point the site at another project or dataset. */
export const SANITY = {
  projectId: process.env.SANITY_PROJECT_ID || "qdobji4t",
  dataset: process.env.SANITY_DATASET || "production",
  apiVersion: process.env.SANITY_API_VERSION || "2025-02-19",
};

/* image fields come back with their URL and size */
const IMG = `..., "url": asset->url, "w": asset->metadata.dimensions.width, "h": asset->metadata.dimensions.height`;
/* The live site builds from the main branch and shows only posts with "Show on live site" on. The dev site (Development branch)
   and local builds show every published post. Posts from before the switch existed have no value and count as live.
   LIVE_SITE=true or false in Vercel overrides the branch check. */
export const IS_LIVE_SITE = process.env.LIVE_SITE ? process.env.LIVE_SITE === "true" : process.env.VERCEL_GIT_COMMIT_REF === "main";
const LIVE_FILTER = IS_LIVE_SITE ? ` && live != false` : "";
const QUERY = `*[_type == "post" && defined(slug.current) && !(_id in path("drafts.**"))${LIVE_FILTER}]{
  _id, _updatedAt, title, "slug": slug.current, description, abstract, date, category, label, readTime, art,
  "cover": cover{ alt, "url": asset->url, "w": asset->metadata.dimensions.width, "h": asset->metadata.dimensions.height },
  "authors": authors[]->{ name, role, "slug": slug.current, "photo": photo.asset->url, "show": coalesce(show, select(hidden == true => "none", "live")) },
  featured, facts[]{ label, value }, math, cite, ctaText, soon,
  body[]{ ..., _type == "image" => { ${IMG} }, _type == "foldOut" => { ..., body[]{ ..., _type == "image" => { ${IMG} } } } }
}`;

export async function sanityQuery<T>(query: string): Promise<T> {
  const { projectId, dataset, apiVersion } = SANITY;
  /* the live API, not the CDN, so a build started by a publish sees that publish */
  const url = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?query=${encodeURIComponent(query)}&perspective=published`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sanity query failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  return ((await res.json()) as { result: T }).result;
}

type SanityPost = {
  _id: string; _updatedAt: string; slug: string; body?: Block[];
  cover?: { alt?: string; url?: string; w?: number; h?: number } | null;
  [k: string]: unknown;
};

/* fields left empty in Sanity come back as null; drop them so the collection's defaults apply */
const clean = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));

export function sanityPosts(): Loader {
  return {
    name: "sanity-posts",
    async load({ store, parseData, renderMarkdown, generateDigest, logger }) {
      /* a failed fetch fails the build, so a Sanity outage can't publish an empty blog */
      const posts = await sanityQuery<SanityPost[]>(QUERY);
      store.clear();
      for (const p of posts) {
        const { _id, _updatedAt, slug, body, cover, ...rest } = p;
        const md = toMarkdown(body ?? []);
        const data = await parseData({
          id: slug,
          data: clean({
            ...rest,
            cover: cover?.url ? { url: cover.url, width: cover.w ?? 1600, height: cover.h ?? 900 } : undefined,
            coverAlt: cover?.alt,
          }),
        });
        store.set({ id: slug, data, body: md, rendered: await renderMarkdown(md), digest: generateDigest(_id + _updatedAt) });
      }
      logger.info(`${posts.length} post${posts.length === 1 ? "" : "s"} from Sanity (${IS_LIVE_SITE ? "live site: dev-only posts left out" : "dev site: all published posts"})`);
    },
  };
}

/* "Where to show this person" in Sanity: live = both sites, dev = the dev site only, none = nowhere (only in `npm run dev`).
   People saved before the choice existed use the old "Hide from the live site" switch: on = none, off = live. */
export type TeamShow = "live" | "dev" | "none";
export const teamVisible = (show: TeamShow | null | undefined) =>
  import.meta.env.DEV || (show ?? "live") === "live" || (show === "dev" && !IS_LIVE_SITE);

/* the About page's team. Everyone comes back; Team.astro keeps the ones teamVisible allows. */
const TEAM_QUERY = `*[_type == "teamMember" && defined(slug.current) && !(_id in path("drafts.**"))]{
  _id, _updatedAt, name, "slug": slug.current, role, group, order, summary, bio, linkedin, scholar, website, x, "show": coalesce(show, select(hidden == true => "none", "live")),
  "photo": photo{ "url": asset->url, "w": asset->metadata.dimensions.width, "h": asset->metadata.dimensions.height }
}`;

type SanityPerson = {
  _id: string; _updatedAt: string; slug: string; bio?: Block[];
  photo?: { url?: string; w?: number; h?: number } | null;
  [k: string]: unknown;
};

export function sanityTeam(): Loader {
  return {
    name: "sanity-team",
    async load({ store, parseData, renderMarkdown, generateDigest, logger }) {
      const people = await sanityQuery<SanityPerson[]>(TEAM_QUERY);
      store.clear();
      for (const p of people) {
        const { _id, _updatedAt, slug, bio, photo, ...rest } = p;
        const md = bio?.length ? toMarkdown(bio) : "";
        const data = await parseData({
          id: slug,
          data: clean({
            ...rest,
            photo: photo?.url ? { url: photo.url, width: photo.w ?? 800, height: photo.h ?? 800 } : undefined,
          }),
        });
        store.set({ id: slug, data, body: md.trim(), rendered: await renderMarkdown(md), digest: generateDigest(_id + _updatedAt) });
      }
      logger.info(`${people.length} team member${people.length === 1 ? "" : "s"} from Sanity`);
    },
  };
}
