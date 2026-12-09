/* Site-wide data. Copy here is the approved v10 copy (12 Oct); change it only after messaging sign-off. */

export interface NavLink { label: string; href: string; soon?: boolean }

/* The blog is hidden on the live site for now: false takes it out of the nav and footer and stops /blog being built.
   It still shows in `npm run dev`, so posts written in Sanity can be checked locally.
   Set this to true to show the blog on the live site too. */
export const SHOW_BLOG = false;
export const blogOn = SHOW_BLOG || import.meta.env.DEV;

/* the Slack community invite, used by the box at the end of every blog post. Put the invite link here. */
export const SLACK_URL = "#";

/* Links are root-relative so they work from every page. */
export const NAV_LINKS: NavLink[] = [
  { label: "About us", href: "/about" },
  ...(blogOn ? [{ label: "Blog", href: "/blog" }] : []),
  // { label: "Careers", href: "#", soon: true },
];

export const FOOTER_LINKS: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "About us", href: "/about" },
  ...(blogOn ? [{ label: "Blog", href: "/blog" }] : []),
  // { label: "Careers", href: "#", soon: true },
  { label: "Request access", href: "/#briefing" },
];

/* About page copy. TODO: drafted from the approved homepage lines; needs messaging sign-off before launch. */
export const ABOUT = {
  title: "About us · Prescera Labs",
  description: "Prescera Labs is a cybersecurity AI lab building foundation models for cyber defence, so security teams can act at machine speed.",
};

/* Blog page copy, from the review file "Prescera Labs - All Pages Draft V1 (22-10-26)". */
export const BLOG = {
  title: "Blog · Prescera Labs",
  description: "The Prescera Labs blog: reports on how the newest AI models attack, tested on Nilgiri, our private test network. Each one gives the method, the results and the limits.",
  lede: "Each new AI model, tested as an attacker. Reports, methods and notes on how far they get.",
};

/* Blog categories, in filter order. The key is what a post's `category` field holds; keep in sync with .pages.yml.
   Colour: research = orange, method = sand (how we test), defence = steel, notes = white. */
export const BLOG_CATEGORIES = { research: "Research", method: "How we test", defence: "Defending networks", notes: "Notes" } as const;
export type BlogCategory = keyof typeof BLOG_CATEGORIES;

/* Cover drawings a post can use (src/scripts/blog-covers.js draws each one; no image files needed). */
export const BLOG_ART = ["attack6", "gauge", "build", "sort", "spread", "hops", "limits"] as const;

/* Team groups, in display order. The first group shows as large portraits, the rest as compact rows.
   The CMS (.pages.yml) offers the same list; keep them in sync. */
export const TEAM_GROUPS = ["Founders", "Board of Directors", "Technical Advisory Board", "Research", "Leadership", "Advisors"] as const;

export interface Tile {
  date: string;
  datetime: string;
  fig: "stack" | "arc" | "grid" | "meter";
  num: string;
  line: string;
  source: { label: string; href: string };
  nowrap?: boolean;
}

export const TILES: Tile[] = [
  {
    date: "JUL 2026", datetime: "2026-07", fig: "stack", num: "~2,500",
    line: "high and critical vulnerabilities published in one month. Five times the earlier record.",
    source: { label: "Epoch AI", href: "https://epoch.ai/data-insights" },
  },
  {
    date: "JUL 2026", datetime: "2026-07", fig: "arc", num: "One weekend", nowrap: true,
    line: "for an autonomous AI agent to move through Hugging Face's systems.",
    /* TODO: Hugging Face source URL (carried over from an earlier draft; confirm before launch) */
    source: { label: "Hugging Face", href: "https://huggingface.co/blog/security-incident-july-2026" },
  },
  {
    date: "APR 2026", datetime: "2026-04", fig: "grid", num: "3 of 10",
    line: "attempts where a frontier AI model completed a simulated corporate network attack end to end, with no active defenders.",
    source: { label: "UK AISI", href: "https://www.aisi.gov.uk/blog/our-evaluation-of-claude-mythos-previews-cyber-capabilities" },
  },
  {
    date: "NOV 2025", datetime: "2025-11", fig: "meter", num: "80–90%",
    line: "of a state-sponsored espionage campaign was run by AI.",
    source: { label: "Anthropic", href: "https://www.anthropic.com/news/disrupting-AI-espionage" },
  },
];

export const TRAITS = [
  { word: "Fast", line: "Attacks run at machine speed, with very little human involvement." },
  { word: "Large-scale", line: "Many attack surfaces are hit at the same time, and each failed attempt costs almost nothing." },
  { word: "Persistent", line: "They keep going day and night, and they are harder to detect and contain." },
];

export const ROLES = [
  "Security leader",
  "Security practitioner",
  "Risk or compliance",
  "Investor",
  "Security researcher",
  "Press",
  "Other",
];
