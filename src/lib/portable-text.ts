/* Sanity's rich text ("Portable Text") → the Markdown the blog already renders.
   The post page builds its numbered sections and contents list from ## headings, so the body becomes Markdown
   (headings, paragraphs, lists) with raw HTML for the blocks that have their own look: the "In short" box,
   figures, images and the fold-out section. The block types match studio/schemaTypes/body.ts. */
import fs from "node:fs";
import path from "node:path";

type Span = { _type: "span"; text: string; marks?: string[] };
type MarkDef = { _key: string; _type: string; href?: string };
type TextBlock = { _type: "block"; style?: string; listItem?: "bullet" | "number"; level?: number; children?: Span[]; markDefs?: MarkDef[] };
type Img = { _type: "image"; url?: string; w?: number; h?: number; alt?: string; caption?: TextBlock[] };
type Fig = { _type: "figure"; name?: string; caption?: TextBlock[] };
type InShort = { _type: "inShort"; title?: string; items?: string[] };
type FoldOut = { _type: "foldOut"; summary?: string; body?: Block[] };
type Code = { _type: "codeBlock"; language?: string; code?: string };
export type Block = TextBlock | Img | Fig | InShort | FoldOut | Code;

/* the figures drawn in code: one file per figure in src/data/figures/, picked by name in Studio */
const FIG_DIR = path.join(process.cwd(), "src/data/figures");

const html = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/* escape what Markdown would read as formatting; quotes stay as they are so they still turn curly,
   and $ stays so posts with "Has equations" on can use $...$ */
const mdText = (s: string) =>
  s.replace(/[\\`*_[\]<>#|~]/g, (c) => "\\" + c).replace(/^(\s*)([-+]|\d+[.)])(?=\s)/gm, (_, sp, m) => sp + m.replace(/([-+.)])/, "\\$1"));
const tickFence = (s: string, min: number) => "`".repeat(Math.max(min, ...[...s.matchAll(/`+/g)].map((m) => m[0].length + 1)));

const DECOR: Record<string, string> = { strong: "strong", em: "em", underline: "u", "strike-through": "s" };

/* one block's text. md: Markdown with inline HTML (paragraphs, headings, list items); otherwise plain HTML (captions) */
function inline(b: TextBlock, md: boolean): string {
  const defs = new Map((b.markDefs ?? []).map((d) => [d._key, d]));
  const linkOf = (s: Span) => (s.marks ?? []).find((m) => defs.get(m)?._type === "link");
  const spans = b.children ?? [];
  let out = "";
  for (let i = 0; i < spans.length; ) {
    const link = linkOf(spans[i]);
    let inner = "";
    for (; i < spans.length && linkOf(spans[i]) === link; i++) {
      const s = spans[i];
      const marks = s.marks ?? [];
      let t: string;
      if (marks.includes("code")) {
        t = md ? (() => { const f = tickFence(s.text, 1); return `${f}${/^`|`$/.test(s.text) ? " " + s.text + " " : s.text}${f}`; })() : `<code>${html(s.text)}</code>`;
      } else {
        /* a line break typed with Shift+Enter */
        t = (md ? mdText(s.text) : html(s.text)).replace(/\n/g, "<br>");
      }
      for (const m of marks) if (DECOR[m]) t = `<${DECOR[m]}>${t}</${DECOR[m]}>`;
      inner += t;
    }
    const href = link ? defs.get(link)?.href : undefined;
    out += href ? `<a href="${html(href)}">${inner}</a>` : inner;
  }
  return out;
}

const captionHtml = (c: TextBlock[] | undefined) => (c ?? []).map((b) => inline(b, false)).filter(Boolean).join(" ");

/* Sanity's image CDN resizes on the fly: ?w=720&auto=format serves WebP/AVIF at 720 px */
export const sanityImg = (url: string, w: number) => `${url}?w=${w}&auto=format&fit=max`;

/* Corrected pictures kept in public/, shown in place of these exact Sanity files (the key is the start of the asset's file name).
   Uploading a new picture in the Studio gives it a new file name, so the Studio's version then shows again and its line here can go. */
const REPLACED: Record<string, string> = {
  c0ec1f319887b015ad59ac96073780da58ac10d2: "/blog/proof-by-exploit/funnel.png",
  "76f5bcbcd69a37225e9af4b0fb64b5c949bb5e3a": "/blog/proof-by-exploit/ipsec-path.png",
  "3b8f7980a8e978ee7e92d0f945ab4c579f4411d5": "/blog/proof-by-exploit/checksum-running-sum.png",
};
const replacedImg = (url: string) => REPLACED[url.split("/").pop()!.split("-")[0]];

export function toMarkdown(blocks: Block[], counter = { n: 0 }): string {
  const parts: string[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) parts.push(list.join("\n")), (list = []); };

  for (const b of blocks ?? []) {
    if (b._type === "block") {
      const text = inline(b, true);
      if (b.listItem) {
        const lvl = Math.max(1, b.level ?? 1);
        list.push(`${"    ".repeat(lvl - 1)}${b.listItem === "number" ? "1." : "-"} ${text}`);
        continue;
      }
      flush();
      if (!text.trim()) continue;
      const st = b.style ?? "normal";
      const h = /^h([1-6])$/.exec(st);
      parts.push(h ? `${"#".repeat(Math.max(2, +h[1]))} ${text}` : st === "blockquote" ? `> ${text}` : text);
      continue;
    }
    flush();
    if (b._type === "inShort") {
      const items = (b.items ?? []).filter(Boolean).map((t) => `<li>${html(t)}</li>`).join("\n");
      parts.push(`<div class="pbe-short">\n<p class="pbe-short__h">${html(b.title || "In short")}</p>\n<ul>\n${items}\n</ul>\n</div>`);
    } else if (b._type === "figure" || b._type === "image") {
      let pic = "";
      if (b._type === "figure") {
        if (!b.name) continue;
        const file = path.join(FIG_DIR, `${b.name}.html`);
        if (!fs.existsSync(file)) throw new Error(`Blog figure "${b.name}" is picked in Sanity but src/data/figures/${b.name}.html does not exist.`);
        pic = fs.readFileSync(file, "utf8").trim().replace(/\n\s*\n/g, "\n"); /* an HTML block ends at a blank line */
      } else {
        if (!b.url) continue;
        /* sizes up to the file's own width, so screens with 2x pixels get a sharp picture */
        const ws = [...new Set([720, 1080, 1440, 2160, 2880].filter((w) => !b.w || w < b.w).concat(b.w ? [b.w] : []))];
        const srcset = (ws.length ? ws : [b.w ?? 720]).map((w) => `${sanityImg(b.url!, w)} ${w}w`).join(", ");
        const local = replacedImg(b.url);
        const src = local ? `src="${local}"` : `src="${sanityImg(b.url, 1440)}" srcset="${srcset}" sizes="(max-width: 767px) 100vw, 880px"`;
        pic = `<img class="pimg" ${src} alt="${html(b.alt ?? "")}"${b.w && b.h ? ` width="${b.w}" height="${b.h}"` : ""} loading="lazy" decoding="async">`;
      }
      parts.push(pic);
      const cap = captionHtml(b.caption);
      /* the caption exactly as written in Studio (no "Figure N." in front) */
      if (cap) parts.push(`<p class="l2-cap">${cap}</p>`);
    } else if (b._type === "foldOut") {
      const inner = toMarkdown(b.body ?? [], counter);
      parts.push(`<details class="pbe-more">\n<summary><span><strong>${html(b.summary || "Read more")}</strong> <em>(click to read more)</em></span></summary>\n\n${inner}\n\n</details>`);
    } else if (b._type === "codeBlock") {
      const code = (b.code ?? "").replace(/\s+$/, "");
      if (!code) continue;
      const f = tickFence(code, 3);
      parts.push(`${f}${b.language && b.language !== "text" ? b.language : ""}\n${code}\n${f}`);
    }
  }
  flush();
  return parts.join("\n\n") + "\n";
}
