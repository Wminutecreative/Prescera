/* Blog posts from Sanity (edited in the Studio in studio/). Read at build time over Sanity's public API: the dataset is public,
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
const QUERY = `*[_type == "post" && defined(slug.current) && !(_id in path("drafts.**"))]{
  _id, _updatedAt, title, "slug": slug.current, description, abstract, date, category, label, readTime, art,
  "cover": cover{ alt, "url": asset->url, "w": asset->metadata.dimensions.width, "h": asset->metadata.dimensions.height },
  "authors": authors[]->{ name, role, url, "photo": photo.asset->url },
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
      logger.info(`${posts.length} post${posts.length === 1 ? "" : "s"} from Sanity`);
    },
  };
}
