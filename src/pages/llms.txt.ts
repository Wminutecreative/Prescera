/* /llms.txt: a plain-text summary of the site for AI tools and LLM crawlers (https://llmstxt.org).
   Built with the site, so the blog list updates whenever a post is published in Sanity.
   Copy here reuses the approved site copy; change it when the site copy changes. */
import type { APIRoute } from "astro";
import { getPosts, postUrl, isoDate } from "../data/blog";
import { ABOUT, blogOn } from "../data/site";

export const GET: APIRoute = async ({ site }) => {
  const base = (site?.href ?? "https://www.presceralabs.ai/").replace(/\/$/, "");
  const posts = blogOn ? await getPosts() : [];

  const lines = [
    "# Prescera Labs",
    "",
    `> ${ABOUT.description}`,
    "",
    "Attackers have frontier AI. Defenders need their own. AI is putting sophisticated cyberattacks within reach of anyone. Prescera Labs is building foundation models for cyber defence, so defenders can act at machine speed.",
    "",
    "Why does cyber defence need specialised models? Defence is continuous: discovery, triage, containment and remediation have to run 24×7, across millions of logs. General models like Qwen or GLM aren't built for that, or for how real attacks unfold. It takes a new class of models, trained on recorded attacks.",
    "",
    "## Pages",
    "",
    `- [Home](${base}/): Why defenders need their own AI, and what Prescera Labs is building.`,
    `- [About us](${base}/about): ${ABOUT.description} Includes the team.`,
    ...(blogOn ? [`- [Blog](${base}/blog): Research and writing from Prescera Labs.`] : []),
    `- [Request access](${base}/#briefing): Request access to Prescera Labs.`,
  ];

  if (posts.length) {
    lines.push("", "## Blog posts", "");
    for (const p of posts) {
      lines.push(`- [${p.data.title}](${base}${postUrl(p)}): ${p.data.description} (${isoDate(p.data.date)})`);
    }
  }

  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
