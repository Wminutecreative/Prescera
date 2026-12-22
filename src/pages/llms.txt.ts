/* /llms.txt: a plain-text summary of the site for AI tools and LLM crawlers (https://llmstxt.org).
   The text below is the approved llms.txt copy; edit it here.
   Blog posts listed in WRITTEN keep their hand-written line. Any other published post is added
   automatically at the end of the "## Blog" list on the next build, using its title and description from Sanity. */
import type { APIRoute } from "astro";
import { getPosts, postUrl, longDate } from "../data/blog";
import { blogOn } from "../data/site";

/* everything up to and including the hand-written blog lines */
const TOP = "# Prescera Labs\n\n> Prescera Labs is a cybersecurity AI lab building foundation AI models for cyber defence, trained on recorded attacks, so security teams can respond at machine speed. Its platform automates defence across four stages: discovery, triage, containment, and remediation. Founded in October 2026 in Bengaluru, India, by Kapil Vaswani, Amit Sharma, and Vamsi Madhav.\n\n## Pages\n\n- [Home](https://www.presceralabs.ai/): Prescera Labs builds AI foundation models purpose built for cyber defence, covering a four stage pipeline of discovery, triage, containment, and remediation. The page makes its case with real world evidence of escalating AI driven attacks (vulnerability disclosures, autonomous network intrusions, frontier model attack simulations, and AI run espionage) and an attack scenario walkthrough (\"Day 0\"). It is backed by venture firms Peak XV and Pratithi Investments, plus angel investors Sriram Rajamani (Corporate Vice President, Microsoft), Ruchir Patwa (Security for AI), Saravanan Manivel (energy industry, low carbon fuels), and Sudip Roy (Co-founder and CTO, Adaption). A request access form is open to security leaders, practitioners, risk and compliance teams, investors, researchers, and press.\n- [About](https://www.presceralabs.ai/about/): Prescera Labs is a 14 person cybersecurity AI lab. Co-founders: Kapil Vaswani, Amit Sharma, Vamsi Madhav. Researchers and engineers: Arun Iyer, Raghav Bhaskar, Piyus Kedia, Dhruv Agarwal, Ashutosh Srivastava, Sarang Galada. Developer relations engineer: Swastika Yadav. Business operations manager: Deepti Pandey. Interns: Harshavardhan Dayanand, Jithendaraa Subramanian, Siddhartha Kumar.\n- [Blog](https://www.presceralabs.ai/blog/): Research and product updates from Prescera Labs on AI driven vulnerability discovery and cyber defence.\n- [Request access](https://www.presceralabs.ai/#briefing): Request access to the Prescera Labs platform.\n\n## Blog\n\n- [Proof by Exploit](https://www.presceralabs.ai/blog/proof-by-exploit/) (11 December 2026), by Piyus Kedia, Kapil Vaswani, and Swastika Yadav: Prescera Labs' AI vulnerability research agent found 43 zero day flaws in the Linux kernel in one month, each with a proof of vulnerability and a candidate patch; three are already patched upstream. Covers two flaws in detail: an IPsec out of bounds write (CVE-2026-143743) and a kernel memory disclosure flaw in `act_csum`. Central claim: AI discovered vulnerabilities should ship with proof and a patch, not disclosure alone.\n";

/* everything after the blog list */
const BOTTOM = "\n## Social\n\n- LinkedIn: https://www.linkedin.com/company/prescera/\n- X: https://x.com/presceralabs\n\n## Press\n\n- [Sahamati mention on X](https://x.com/sahamati/status/2115020025879019594) (October 2026): Sahamati mentioned Prescera Labs.\n\n## Contact\n\n- Email: contact@presceralabs.ai\n- Office: 235, Binnamangala, 2nd Floor, 13th Cross, 2nd Stage, Indiranagar, Bengaluru 560038, Karnataka, India\n";

/* slugs of posts that already have a hand-written line above */
const WRITTEN = ["proof-by-exploit"];

export const GET: APIRoute = async () => {
  const posts = blogOn ? await getPosts() : [];
  const extra = posts
    .filter((p) => !WRITTEN.includes(p.id))
    .map((p) => `- [${p.data.title}](https://www.presceralabs.ai${postUrl(p)}/) (${longDate(p.data.date)}): ${p.data.description}\n`)
    .join("");

  return new Response(TOP + extra + BOTTOM, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
