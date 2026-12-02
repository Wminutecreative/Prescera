/* Blog helpers shared by the listing (src/pages/blog/index.astro) and the post page (src/pages/blog/[slug].astro). */
import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"blog">;

/* every published post, newest first. Drafts show in `npm run dev` only. */
export async function getPosts(): Promise<Post[]> {
  const all = await getCollection("blog", (p) => import.meta.env.DEV || !p.data.draft);
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const postUrl = (p: Post) => `/blog/${p.id}`;

/* "14 Oct 2026" on cards, "14 October 2026" on the post page */
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const shortDate = (d: Date) => `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
export const longDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/* minutes to read: the post's readTime, or the word count at 220 words a minute (tags and equations left out) */
export function readTime(p: Post): number {
  if (p.data.readTime) return p.data.readTime;
  const words = (p.body ?? "").replace(/<[^>]+>/g, " ").replace(/\$\$[\s\S]*?\$\$/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/* a stable number per post, so its cover drawing never changes between builds */
export function seed(id: string): number {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return h + 1;
}
