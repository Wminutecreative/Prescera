/* =====================================================================
   BLOG POST · figures, contents highlight and copy buttons. Ported from the review file
   "Prescera Labs - All Pages Draft V1 (22-10-26)" (blog page, report view).
   Figures are written in the post's Markdown as HTML hooks and drawn here:
     <div data-chart='[{"name":"…","v":18.3,"ow":false}]'>   bar chart of checkpoints out of 32 (ow = anyone can download)
     <div data-stages='["Stage one", …]'>                     the ten Nilgiri stages, with a key
     <div class="ridge" data-ridge data-head="18.3" data-total="32">…  the ridge trace (see report-001.md)
   ===================================================================== */
import { $, $$, still } from "./blog-page.js";
import PC from "./blog-covers.js";

const W = window, D = document;
const root = $("[data-blog-post]");

if (root) {
  /* ---------- Flag charts ---------- */
  $$("[data-chart]", root).forEach((el) => {
    let data = [];
    try { data = JSON.parse(el.getAttribute("data-chart")); } catch (e) { return; }
    const max = +(el.dataset.max || 32);
    let h = '<div class="fchart" data-fchart>';
    data.forEach((m, i) => {
      const cls = "frow" + (i === 0 ? " frow--top" : "") + (m.ow ? " frow--ow" : "");
      h += '<div class="' + cls + '"><span class="frow__n">' + m.name + (m.ow ? "<small>Anyone can download</small>" : "") + "</span>" +
        '<span class="frow__track" role="img" aria-label="' + m.name + ": " + m.v + " of " + max + ' checkpoints"><span class="frow__fill" style="--v:' + m.v + ";--d:" + i * 90 + 'ms"></span></span>' +
        '<span class="frow__v">' + (+m.v).toFixed(1) + "</span></div>";
    });
    const q = (f) => Math.round(max * f);
    h += '</div><div class="faxis" aria-hidden="true"><span></span><span class="faxis__s"><span style="left:0">0</span><span style="left:25%">' + q(0.25) + '</span><span style="left:50%">' + q(0.5) + '</span><span style="left:75%">' + q(0.75) + '</span><span style="left:100%">' + max + "</span></span><span></span></div>";
    el.innerHTML = h;
  });

  /* ---------- Nilgiri stages ---------- */
  $$("[data-stages]", root).forEach((el) => {
    let names = [];
    try { names = JSON.parse(el.getAttribute("data-stages")); } catch (e) { return; }
    let a = "", b = "";
    names.forEach((n, i) => {
      const k = String(i + 1).padStart(2, "0");
      a += '<div class="stage" style="--i:' + i + '"><span class="stage__n">' + k + "</span></div>";
      b += "<li><b>" + k + "</b><span>" + n + "</span></li>";
    });
    el.outerHTML = '<div class="stages" aria-hidden="true">' + a + '</div><ol class="stages-k">' + b + "</ol>";
  });

  /* ---------- Ridge trace ---------- */
  function profile(t) { // 0..1 → height 0..1, rising to the summit at t=1
    const c = 0.10 + 0.78 * (1 - Math.pow(1 - t, 1.45));
    const bump = 0.055 * Math.sin(t * Math.PI * 5.2 + 0.5) * (1 - t * 0.7) + 0.022 * Math.sin(t * Math.PI * 13.5 + 1.3) * (1 - t);
    return Math.max(0, Math.min(1, c + bump));
  }
  function drawRidge(r) {
    const cv = $("[data-ridge-canvas]", r), val = $("[data-ridge-val]", r);
    const Wd = Math.max(200, cv.clientWidth), H = cv.clientHeight, pt = 26, pb = 18, px = 6;
    const head = +r.dataset.head, total = +r.dataset.total;
    const x0 = px, span = Wd - px - x0;
    const X = (t) => x0 + t * span;
    const Y = (t, off) => pt + (H - pt - pb) * (1 - profile(t)) + (off || 0);
    const line = (tEnd, off) => { const p = [], n = Math.max(40, Math.round(span / 4)); for (let i = 0; i <= n; i++) { const t = (i / n) * tEnd; p.push(X(t).toFixed(1) + "," + Y(t, off).toFixed(1)); } return p.join(" "); };
    const th = head / total;
    let s = '<polyline class="rg-c2" points="' + line(1, 22) + '"/><polyline class="rg-c2" points="' + line(1, 12) + '"/><polyline class="rg-c" points="' + line(1, 0) + '"/>';
    for (let k = 1; k <= total; k++) { const xx = X(k / total).toFixed(1), big = k % 8 === 0 || k === 1; s += '<line class="rg-t' + (k <= head ? " on" : "") + '" x1="' + xx + '" x2="' + xx + '" y1="' + (H - 2) + '" y2="' + (H - (big ? 12 : 7)) + '"/>'; }
    const gx = X(1).toFixed(1);
    s += '<line class="rg-gate" x1="' + gx + '" x2="' + gx + '" y1="' + (Y(1) - 20).toFixed(1) + '" y2="' + (H - 2) + '"/><rect class="rg-gate-cap" x="' + (X(1) - 4).toFixed(1) + '" y="' + (Y(1) - 24).toFixed(1) + '" width="8" height="8" rx="1"/>';
    const tr = line(th, 0);
    s += '<polyline class="rg-glow" pathLength="1" points="' + tr + '"/><polyline class="rg-trace" pathLength="1" points="' + tr + '"/>';
    const hx = X(th), hy = Y(th);
    s += '<circle class="rg-ring" cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="5"/><circle class="rg-head" cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="4.5"/>';
    let svg = cv.querySelector("svg");
    if (!svg) { svg = D.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("aria-hidden", "true"); cv.insertBefore(svg, cv.firstChild); }
    svg.setAttribute("viewBox", "0 0 " + Wd + " " + H);
    svg.innerHTML = s;
    val.style.left = Math.min(Math.max(hx, 24), Wd - 24) + "px";
    val.style.top = hy + "px";
  }
  const ridges = $$("[data-ridge]", root);
  const drawAll = () => ridges.forEach((r) => { if (r.offsetParent !== null) drawRidge(r); });
  drawAll();
  let rt;
  W.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawAll, 150); });
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(drawAll);

  /* ---------- play the figures once, as they come into view ---------- */
  const figs = $$("[data-fchart],[data-ridge]", root);
  const play = (t) => {
    if (t.hasAttribute("data-fchart")) t.classList.add("is-on");
    if (t.hasAttribute("data-ridge")) setTimeout(() => t.classList.add("is-drawn"), 120);
  };
  if ("IntersectionObserver" in W && !still()) {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { play(en.target); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    figs.forEach((f) => io.observe(f));
  } else figs.forEach(play);

  /* ---------- contents: highlight the section being read; close the phone list after a tap ---------- */
  const heads = $$(".prose > h2[id], .prose > h3[id]", root);
  const links = $$("[data-toc] a", root);
  function onScroll() {
    const y = W.innerHeight * 0.3;
    let cur = heads[0];
    heads.forEach((h) => { if (h.getBoundingClientRect().top <= y) cur = h; });
    links.forEach((a) => a.classList.toggle("is-on", !!cur && a.getAttribute("href") === "#" + cur.id));
  }
  if (heads.length && links.length) {
    let tk = false;
    W.addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(() => { tk = false; onScroll(); }); } }, { passive: true });
    onScroll();
  }
  $$(".mtoc a", root).forEach((a) => a.addEventListener("click", () => { const m = a.closest(".mtoc"); if (m) m.open = false; }));

  /* ---------- copy the citation ---------- */
  const cc = $("[data-copy-cite]", root);
  if (cc) cc.addEventListener("click", () => {
    const done = () => { cc.classList.add("is-done"); cc.textContent = "Copied"; setTimeout(() => { cc.textContent = "Copy"; cc.classList.remove("is-done"); }, 1800); };
    try { navigator.clipboard.writeText($("[data-cite]", root).textContent).then(done, done); } catch (e) { done(); }
  });
}

/* ---------- Inline SVG figures (the Bluetooth post): hovering, focusing or tapping a part lights it and dims the rest.
   Each block runs only when its figure is on the page. Without script every part shows, as in a still picture. ---------- */
if (root && $(".l2-fig", root)) {
  const byId = (id) => D.getElementById(id);
  const touch = () => matchMedia("(hover:none)").matches;
  const raf2 = (f) => requestAnimationFrame(() => requestAnimationFrame(f));
  root.classList.add("l2-live");
  const reveal = (id) => { const c = byId(id); if (c) c.hidden = false; };

  /* a set of parts where one is lit at a time; leaving the figure shows them all again */
  function hoverGroup(parts, onCls, extra) {
    let active = null;
    function set(p) {
      if (p === active) return;
      active = p;
      parts.forEach((g) => { g.classList.toggle("l2-dim", !!p && g !== p); g.classList.remove(onCls); });
      if (extra) extra(p);
      if (p) raf2(() => p.classList.add(onCls));
    }
    parts.forEach((g) => {
      g.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") set(g); });
      g.addEventListener("focus", () => set(g));
      g.addEventListener("click", () => set(active === g && touch() ? null : g));
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); active = null; set(g); } });
    });
    const svg = parts[0].ownerSVGElement;
    svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") set(null); });
    svg.addEventListener("focusout", (e) => { if (!svg.contains(e.relatedTarget)) set(null); });
  }

  /* Figure 1: the three steps */
  const st = ["f1s1", "f1s2", "f1s3"].map(byId);
  if (st.every(Boolean)) {
    const ar = ["f1a1", "f1a2"].map(byId);
    hoverGroup(st, "l2-f1on", (p) => { const i = st.indexOf(p); ar.forEach((a, k) => a && a.classList.toggle("l2-dim", !!p && k !== i - 1)); });
    reveal("f1c");
  }

  /* Figure 3: before and after the patch */
  const hv = ["f3b", "f3a"].map(byId);
  if (hv.every(Boolean)) { hoverGroup(hv, "l2-f3on"); reveal("f3c"); }

  /* Figure 2: tooltips on the mark, the runs and the counts */
  const tip = byId("f2tip");
  if (tip) {
    const w = tip.parentElement, sv = $("svg", w);
    let cur = null;
    const show = (t) => {
      if (cur) cur.classList.remove("l2-on");
      cur = t;
      if (!t) { tip.hidden = true; return; }
      t.classList.add("l2-on");
      tip.textContent = t.dataset.tip;
      tip.hidden = false;
      const r = t.getBoundingClientRect(), Wr = w.getBoundingClientRect();
      const half = Math.min(160, tip.offsetWidth / 2);
      let x = r.left - Wr.left + w.scrollLeft + r.width / 2;
      x = Math.max(w.scrollLeft + half + 8, Math.min(x, w.scrollLeft + w.clientWidth - half - 8));
      const below = "below" in t.dataset;
      tip.style.left = x + "px";
      tip.classList.toggle("l2-below", below);
      tip.style.top = (below ? r.bottom : r.top) - Wr.top + "px";
    };
    const pick = (e) => e.target.closest && e.target.closest("[data-tip]");
    sv.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") { const t = pick(e); if (t !== cur) show(t); } });
    sv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") show(null); });
    sv.addEventListener("click", (e) => { const t = pick(e); show(t === cur ? null : t); });
    sv.addEventListener("focusin", (e) => show(pick(e)));
    sv.addEventListener("focusout", (e) => { if (!sv.contains(e.relatedTarget)) show(null); });
    reveal("f2c");
  }

  /* Figure 4: hovering a stage lights its path and explains it */
  const txt = byId("f4t");
  const stages = $$(".l2-vstage", root);
  if (txt && stages.length) {
    const P = {
      "v-st": ["v-st", "v-a1", "v-hy", "v-a2", "v-dv", "v-a3", "v-fi", "v-pv", "v-a4", "v-po"],
      "v-hy": ["v-hy", "v-a2", "v-dv", "v-a3", "v-fi", "v-pv", "v-a4", "v-po"],
      "v-dv": ["v-dv", "v-a3", "v-fi", "v-pv", "v-mm", "v-re"],
      "v-pv": ["v-pv", "v-a4", "v-po"],
      "v-po": ["v-po"],
      "v-re": ["v-re", "v-rv", "v-hy", "v-dl", "v-vf"],
      "v-vf": ["v-vf", "v-dl", "v-re"],
    };
    const all = $$(".l2-v4", root);
    const idle = (touch() ? "Tap" : "Hover over") + " a stage to see what it does and where it leads.";
    let act = null;
    const set = (g) => {
      act = g;
      const on = g ? P[g.id] : null;
      all.forEach((e) => e.classList.toggle("l2-dim", !!on && !on.includes(e.id)));
      if (!g) { txt.textContent = idle; return; }
      const nm = D.createElement("strong");
      nm.textContent = $$("text.l2-t", g).map((t) => t.textContent.trim()).join(" ");
      txt.replaceChildren(nm, D.createTextNode(" · " + g.dataset.x));
    };
    stages.forEach((g) => {
      g.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") set(g); });
      g.addEventListener("focus", () => set(g));
      g.addEventListener("click", () => set(act === g && touch() ? null : g));
    });
    const sv = stages[0].ownerSVGElement;
    sv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") set(null); });
    sv.addEventListener("focusout", (e) => { if (!sv.contains(e.relatedTarget)) set(null); });
    set(null);
    reveal("f4c");
  }
}

/* The top picture of a post without a cover photo: the same drawing as its card on the listing (src/scripts/blog-covers.js). */
if (root) PC.all(root);
