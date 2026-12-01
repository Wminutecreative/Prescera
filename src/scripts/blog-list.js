/* =====================================================================
   BLOG LISTING · search, category filter, sort and pages, over the cards Astro already rendered.
   Ported from the review file "Prescera Labs - All Pages Draft V1 (22-10-26)" (blog page, index view).
   Browsing "All" with no search hides the featured posts from the grid, as they are already shown above it.
   ===================================================================== */
import PC from "./blog-covers.js";
import { $, $$ } from "./blog-page.js";

const root = $("[data-blog-list]");
if (root) {
  const PER = 8;
  const featured = (root.dataset.featured || "").split(",").filter(Boolean);
  const total = +root.dataset.total || 0;
  const cards = $$("[data-cards] > .card", root);
  const grid = $("[data-cards]", root), count = $("[data-count]", root), empty = $("[data-empty]", root), pager = $("[data-pager]", root);
  const listWrap = $("[data-listwrap]", root), listH = $("[data-listh]", root), featWrap = $("[data-featwrap]", root);
  const input = $("[data-search]", root), clear = $("[data-clear]", root), sort = $("[data-sort]", root), cats = $("[data-cats]", root);
  const NAME = {};
  $$("[data-cat]", cats).forEach((b) => { NAME[b.dataset.cat] = b.firstChild.textContent.trim(); });
  /* keep each title's text, so search highlights can be added and removed */
  cards.forEach((c) => { const t = $("[data-t]", c); c._t = t; c._text = t.textContent; });
  const state = { cat: "all", q: "", sort: "new", page: 1 };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function hl(s) {
    const e = esc(s);
    if (!state.q) return e;
    const q = esc(state.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return e.replace(new RegExp("(" + q + ")", "ig"), "<mark>$1</mark>");
  }

  function render() {
    const q = state.q.toLowerCase();
    const browsing = state.cat === "all" && !q;
    let list = cards.filter((c) => (state.cat === "all" || c.dataset.cat === state.cat) && (!q || c.dataset.q.indexOf(q) > -1));
    list.sort((a, b) => { const r = a.dataset.date < b.dataset.date ? 1 : a.dataset.date > b.dataset.date ? -1 : 0; return state.sort === "new" ? r : -r; });
    if (browsing) list = list.filter((c) => featured.indexOf(c.dataset.post) < 0);
    if (featWrap) featWrap.hidden = !browsing;
    listH.textContent = browsing ? "All posts" : state.q ? "Search results" : NAME[state.cat];

    const pages = Math.max(1, Math.ceil(list.length / PER));
    if (state.page > pages) state.page = pages;
    const n = list.length, shown = list.slice((state.page - 1) * PER, state.page * PER);

    /* order the grid by the current sort, then show only this page */
    list.forEach((c) => grid.appendChild(c));
    cards.forEach((c) => { c.hidden = shown.indexOf(c) < 0; c.classList.remove("is-in"); c._t.innerHTML = hl(c._text); });
    shown.forEach((c, i) => { c.style.setProperty("--cd", i * 50 + "ms"); void c.offsetWidth; c.classList.add("is-in"); });
    PC.all(grid);

    let ph = '<button type="button" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? " disabled" : "") + ">← Previous</button>";
    for (let k = 1; k <= pages; k++) ph += '<button type="button" data-page="' + k + '"' + (k === state.page ? ' aria-current="page"' : "") + ">" + k + "</button>";
    ph += '<button type="button" data-page="' + (state.page + 1) + '"' + (state.page >= pages ? " disabled" : "") + ">Next →</button>";
    pager.innerHTML = ph;
    pager.hidden = pages < 2;

    count.textContent = browsing ? "" : "Showing " + n + " of " + total + (state.cat !== "all" ? " · " + NAME[state.cat] : "") + (state.q ? ' · "' + state.q + '"' : "");
    empty.hidden = n > 0 || browsing;
    grid.hidden = n === 0;
    /* when every post is already featured, there is no "All posts" list to show */
    listWrap.hidden = browsing && n === 0;
    clear.hidden = !state.q;
  }

  function setCat(cat) {
    state.cat = cat; state.page = 1;
    $$("[data-cat]", cats).forEach((x) => x.setAttribute("aria-selected", String(x.dataset.cat === cat)));
  }
  const toList = () => $("#all").scrollIntoView({ behavior: "smooth", block: "start" });

  cats.addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; setCat(b.dataset.cat); b.scrollIntoView({ block: "nearest", inline: "nearest" }); render(); });
  let t;
  input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state.q = input.value.trim(); state.page = 1; render(); }, 120); });
  clear.addEventListener("click", () => { input.value = ""; state.q = ""; render(); input.focus(); });
  sort.addEventListener("change", () => { state.sort = sort.value; state.page = 1; render(); });
  pager.addEventListener("click", (e) => { const b = e.target.closest("[data-page]"); if (!b || b.disabled) return; state.page = +b.dataset.page; render(); toList(); });
  $$("[data-try]", root).forEach((b) => b.addEventListener("click", () => { input.value = b.dataset.try; state.q = b.dataset.try; state.page = 1; render(); toList(); }));
  $("[data-reset]", root).addEventListener("click", () => { input.value = ""; state.q = ""; setCat("all"); render(); });
  /* "/" jumps to the search box */
  document.addEventListener("keydown", (e) => {
    const a = document.activeElement, tag = a && a.tagName;
    if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") { e.preventDefault(); input.focus(); }
  });

  PC.all(root);
  render();
}
