/* =====================================================================
   BLOG POST · figures, contents highlight and copy buttons. Ported from the review file
   "Prescera Labs - All Pages Draft V1 (22-10-26)" (blog page, report view).
   Figures are written in the post's Markdown as HTML hooks and drawn here:
     <div data-chart='[{"name":"…","v":18.3,"ow":false}]'>   bar chart of checkpoints out of 32 (ow = anyone can download)
     <div data-stages='["Stage one", …]'>                     the ten Nilgiri stages, with a key
     <div class="ridge" data-ridge data-head="18.3" data-total="32">…  the ridge trace (see report-001.md)
   ===================================================================== */
import { $, $$, still } from "./blog-page.js";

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
  const heads = $$(".prose > h2[id]", root);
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
