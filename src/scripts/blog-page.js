/* =====================================================================
   BLOG · behaviour shared by the listing and the post page: reveal on scroll, the nav's scrolled state,
   and the mobile "Request access" bar. Same rules as src/scripts/about.js.
   ===================================================================== */
const W = window, D = document, html = D.documentElement;
const mq = W.matchMedia ? W.matchMedia("(prefers-reduced-motion: reduce)") : null;
if (mq && mq.addEventListener) mq.addEventListener("change", (e) => html.classList.toggle("no-motion", e.matches));
/* figures start hidden only once this script runs, so without JS everything shows */
html.classList.add("bjs");

export const still = () => html.classList.contains("no-motion");
export const $ = (s, r) => (r || D).querySelector(s);
export const $$ = (s, r) => [].slice.call((r || D).querySelectorAll(s));

/* reveal: each .rv fades up once it scrolls into view, staggered by its place among its siblings */
$$(".blog .rv").forEach((n) => n.style.setProperty("--rd", Array.prototype.indexOf.call(n.parentNode.children, n) * 60 + "ms"));
if ("IntersectionObserver" in W) {
  const rio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } }), { threshold: 0.15 });
  $$(".blog .rv").forEach((n) => rio.observe(n));
} else $$(".blog .rv").forEach((n) => n.classList.add("in"));

/* nav scrolled state, and the mobile bar once the reader is past the page header */
const nav = $("[data-nav]"), mbar = $("[data-mbar]");
let ticking = false;
function onScroll() {
  ticking = false;
  const y = W.scrollY || 0;
  if (nav) nav.classList.toggle("is-scrolled", y > 8);
  if (mbar) mbar.classList.toggle("on", y > 420);
}
W.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();
