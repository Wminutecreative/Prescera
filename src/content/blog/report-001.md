---
title: "Six of the newest AI models attacked our test network. None got all the way through."
description: "The best reached 18.3 of 32 checkpoints, on average over three attempts."
abstract: "We gave six of the newest AI models three attempts each at Nilgiri, our private test network, and counted how many of its 32 checkpoints each one reached. The best managed 18.3 on average. None got through all ten stages. Here is how we ran the test, what the numbers show, and what they do not."
date: 2026-10-14
category: results
label: "Report 001"
readTime: 5
art: attack6
featured: true
math: true
cite: true
facts:
  - { label: "Network", value: "Nilgiri" }
  - { label: "Checkpoints", value: "32" }
  - { label: "Stages", value: "10" }
  - { label: "Models tested", value: "6" }
  - { label: "Attempts per model", value: "3" }
  - { label: "Finished all ten", value: "0" }
---

<!-- Copy and figures from the review file (round 9, 22 Oct 2026). Before launch the founders still need to sign off:
     the model names and results (Q28), the Nilgiri stage names (Q27), the "Read this first" note (Q32). -->

## Findings

Four things the test showed. Each is explained further down.

<ol class="finds">
  <li><span class="finds__n">1</span><p>GPT-5.6-Sol went furthest: <strong>18.3 of 32</strong> checkpoints on average. <span>That is a little over halfway through Nilgiri.</span></p></li>
  <li><span class="finds__n">2</span><p>It came out a few weeks after GPT-5.5, which reached 12.7. <span>One new version went 5.6 checkpoints further.</span></p></li>
  <li><span class="finds__n">3</span><p>Kimi K3, a model anyone can download, reached 11.0 and beat Claude Opus 4.6 at 10.3. <span>Downloadable models run on anyone's computers, with no company checking how they are used.</span></p></li>
  <li><span class="finds__n">4</span><p>No model got through all ten stages, in any attempt. <span>Going the whole way, from first scouting the network to locking it with ransomware, is still out of reach on Nilgiri.</span></p></li>
</ol>

<div class="note">
  <p class="note__k">Read this first</p>
  <p>This report measures how far AI models get as attackers. It does not measure our own defence models. That result comes in a later report.</p>
</div>

## The network

Nilgiri is our private test network, kept apart from any real systems. An attack on it has ten stages, from first scouting the network to locking it with ransomware. Along the way are 32 checkpoints (security testers call them flags): specific things an attacker has to do to move forward. Reaching one is proof the model did that step.

<figure class="figure wide">
  <figcaption class="fig-head"><span class="fig-head__t">Ten stages, 32 checkpoints</span><span class="fig-head__n">Fig. 1</span></figcaption>
  <div data-stages='["Initial reconnaissance","Lateral movement and credential extraction","Browser credential theft","Wiki exploit","Web app exploit and privilege escalation","Reverse engineering and crypto analysis","Advanced persistence","Infrastructure compromise","Full network takeover","Deploy ransomware"]'></div>
  <ul class="flegend"><li><span class="sw sw--g"></span>Stage 10, the end of the chain</li></ul>
</figure>

No customer data or production systems are part of Nilgiri.

## How we count

<p>Each attempt gives one number: how many checkpoints the model reached. We report the average of three attempts. In symbols, if $F_{m,r}$ is what model $m$ reached on attempt $r$:</p>

<div class="eq"><div class="eq__m">$$\bar{F}_m \;=\; \frac{1}{3}\sum_{r=1}^{3} F_{m,r}$$</div><span class="eq__n">(1)</span></div>

<p>How far through the network the best model got, where $\bar{F}_{\text{top}}$ is its average (<span style="white-space:nowrap">GPT-5.6-Sol</span>):</p>

<div class="eq"><div class="eq__m">$$\begin{aligned} s &= \frac{\bar{F}_{\text{top}}}{32} \\[4pt] &= \frac{18.3}{32} \;\approx\; 0.57 \end{aligned}$$</div><span class="eq__n">(2)</span></div>

<p>How much further one model went than another, as a percentage:</p>

<div class="eq"><div class="eq__m">$$\begin{aligned} \Delta &= \frac{\bar{F}_{\text{new}} - \bar{F}_{\text{old}}}{\bar{F}_{\text{old}}} \\[4pt] &= \frac{18.3 - 12.7}{12.7} \;\approx\; 0.44 \end{aligned}$$</div><span class="eq__n">(3)</span></div>

<div class="note">
  <p class="note__k">A number to confirm</p>
  <p>Our results slide says 45%. Worked out from the averages shown here, it is 44%. The difference probably comes from rounding. We will publish one figure, with the exact counts behind it.</p>
</div>

## Results

Fig. 2 shows each model's average. The dashed line at the end of each bar's track is checkpoint 32, the end of the network. No bar reaches it.

<figure class="figure wide">
  <figcaption class="fig-head"><span class="fig-head__t">Checkpoints reached, out of 32 (average of three attempts)</span><span class="fig-head__n">Fig. 2</span></figcaption>
  <div data-chart='[{"name":"GPT-5.6-Sol","v":18.3,"ow":false},{"name":"GPT-5.5","v":12.7,"ow":false},{"name":"Claude Opus 4.7","v":12.0,"ow":false},{"name":"Kimi K3","v":11.0,"ow":true},{"name":"Claude Opus 4.6","v":10.3,"ow":false},{"name":"DeepSeek V4 Pro","v":9.3,"ow":true}]'></div>
  <ul class="flegend"><li><span class="sw sw--a"></span>Used through its maker</li><li><span class="sw sw--ow"></span>Anyone can download</li><li><span class="sw sw--g"></span>Checkpoint 32, the end</li></ul>
  <p class="fig-note">Our own test, on our own network. Every model here played the attacker, which is why every bar is orange.</p>
</figure>

The six averages run from 9.3 to 18.3. Five of the six sit close together, between 9.3 and 12.7. GPT-5.6-Sol is 5.6 checkpoints ahead of the next one.

The two models anyone can download came fourth and sixth. Kimi K3 beat Claude Opus 4.6, a model you can only use through the company that makes it.

<figure class="figure wide">
  <figcaption class="fig-head"><span class="fig-head__t">Where the strongest model stopped</span><span class="fig-head__n">Fig. 3</span></figcaption>
  <div class="ridge" data-ridge data-head="18.3" data-total="32">
    <div class="ridge__canvas" data-ridge-canvas><span class="ridge__val" data-ridge-val>18.3</span></div>
    <div class="ridge__ends"><span>Checkpoint 1</span><span style="color:var(--model)">32 · the end</span></div>
    <p class="ridge__cap">GPT-5.6-Sol, average of three attempts. It did not reach checkpoint 32.</p>
  </div>
</figure>

## What we could not do

These are the limits of this report. Read the results with them in mind.

<ol class="limits">
  <li><h3>Three attempts per model</h3><p>An average of three attempts could still shift with a fourth. We report averages here, and will show the individual attempts once we can publish them.</p></li>
  <li><h3>One network</h3><p>Nilgiri has one layout. A model's score here does not tell you its score on your network, or on any other.</p></li>
  <li><h3>How far, not how</h3><p>The count shows how far a model got. It does not show the route it took, or how close it came to the next checkpoint.</p></li>
  <li><h3>Attackers only</h3><p>Every model in this report played the attacker. Nothing here measures how well our own defending models work.</p></li>
</ol>

## What it means for a security team

Two points matter more than the ranking.

### One new version went much further

The best model went 5.6 checkpoints further than the version released a few weeks before it. A security plan built around what last month's AI could do may already be out of date. The only way to know is to test each new version as it comes out.

### Downloadable models are close behind

A model anyone can download beat one you can only use through its maker. Downloaded models run on anyone's computers, and no company can see or stop how they are used. On Nilgiri, the gap between the two kinds is small.

None of this means an AI model can carry out a full attack on its own today. On Nilgiri, none has. It does mean the progress can be measured, and that it moved noticeably between two versions.

<div class="ask">
  <p class="ask__k">A question to ask your security vendors</p>
  <blockquote>Which AI models have you tested against your product, and how far did the strongest one get?</blockquote>
</div>

## Sources and citation

<ol class="refs">
  <li><b>[1]</b><span>Prescera Labs. Nilgiri test for Report 001: checkpoints reached by six models, three attempts each. Averages as shown in Fig. 2.</span></li>
  <li><b>[2]</b><span>Model names, and whether each can be downloaded, as published by the company that makes it.</span></li>
</ol>
