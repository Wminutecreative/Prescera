/* /llms.txt: a plain-text summary of the site for AI tools and LLM crawlers (https://llmstxt.org).
   The text below is the approved llms.txt copy; edit it here.
   Blog posts listed in WRITTEN keep their hand-written line. Any other published post is added
   automatically under "## Blog" on the next build, using its title and description from Sanity. */
import type { APIRoute } from "astro";
import { getPosts, postUrl, longDate } from "../data/blog";
import { blogOn } from "../data/site";

const TEXT = `# Prescera Labs

> Prescera Labs is a cybersecurity AI lab building specialised foundation models for cyber defence, trained on recorded attacks, so security teams can respond at machine speed. Its platform automates defence across four stages: discovery, triage, containment, and remediation. Founded by Kapil Vaswani, Amit Sharma, and Vamsi Madhav.

## Pages

- [Home](https://www.presceralabs.ai): Overview of Prescera Labs' mission and automated defence stages (discovery, triage, containment, remediation); includes access request form for security leaders, practitioners, risk/compliance teams, investors, researchers, and press.
- [About](https://www.presceralabs.ai/about): Company mission and team, 14 members including co-founders Kapil Vaswani, Amit Sharma, and Vamsi Madhav.
- [Blog](https://www.presceralabs.ai/blog): Research and product updates from Prescera Labs.
- [Request access](https://www.presceralabs.ai/#briefing): Request access to Prescera Labs.

## Blog

- [Proof by Exploit](https://www.presceralabs.ai/blog/proof-by-exploit) (11 December 2026): How Prescera's AI vulnerability research agent found and disclosed 43 zero day flaws in the Linux kernel within a month, including two memory safety CVEs now fixed upstream.
`;

/* slugs of posts that already have a hand-written line above */
const WRITTEN = ["proof-by-exploit"];

export const GET: APIRoute = async () => {
  const posts = blogOn ? await getPosts() : [];
  const extra = posts
    .filter((p) => !WRITTEN.includes(p.id))
    .map((p) => `- [${p.data.title}](https://www.presceralabs.ai${postUrl(p)}) (${longDate(p.data.date)}): ${p.data.description}`);

  const body = extra.length ? TEXT + extra.join("\n") + "\n" : TEXT;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
