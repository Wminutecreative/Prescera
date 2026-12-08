/* Figures drawn in code. Each one is a file in src/data/figures/ in the website repo (value = file name without .html).
   To add one: put the SVG in src/data/figures/<name>.html, add a line here, then deploy the Studio again. */
export const FIGURES = [
  { value: "maintainer-steps", title: "Proof by exploit: steps left to the maintainer (7 vs 3)" },
  { value: "time-to-fix", title: "Proof by exploit: time to a fix" },
  { value: "where-linux-runs", title: "Proof by exploit: where Linux runs" },
  { value: "funnel", title: "Proof by exploit: found → proven → fixed funnel" },
  { value: "ipsec-path", title: "Proof by exploit: IPsec path, user space to kernel memory" },
  { value: "checksum-running-sum", title: "Proof by exploit: checksum running-sum trick" },
];
