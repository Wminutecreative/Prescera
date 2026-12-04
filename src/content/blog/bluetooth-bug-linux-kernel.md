---
title: "Finding and fixing a Bluetooth bug in the Linux kernel"
description: "We found and fixed a use-after-free read in the Linux kernel's Bluetooth L2CAP receive path. The fix is in Linux 7.4-rc4."
abstract: "Our team found and fixed a use-after-free read in the Linux kernel's Bluetooth L2CAP receive path. Here is how L2CAP held on to a buffer after handing it off, how we verified the failure, and how our patch fixed it."
date: 2026-12-03
category: research
readTime: 10
featured: true
cover: ../../assets/blog/bluetooth-bug-linux-kernel.png
coverAlt: "A freed 240-byte socket buffer drawn as a grid of bytes. The chan->sdu pointer still points into it, at byte 112, where a four-byte read lands."
ctaText: "Request early access to Prescera and be among the first teams to use it. If you work on kernel security or vulnerability research, you can also join our Slack community to talk through findings like this one with the researchers behind them."
facts:
  - { label: "Component", value: "Bluetooth L2CAP" }
  - { label: "Bug", value: "Use-after-free read" }
  - { label: "Caught by", value: "KASAN" }
  - { label: "Fixed in", value: "Linux 7.4-rc4" }
---

<!-- Copy and figures from "L2CAP Blog Preview v2" (draft v7). The figures are inline SVG; their styles are the .l2-* rules
     in src/styles/blog.css and their hover/tap behaviour is in src/scripts/blog-post.js. -->

<p>According to <a href="https://cloud.google.com/blog/topics/threat-intelligence/vulnerability-discovery-and-exploitation-trends-in-the-ai-era">Google Threat Intelligence</a>, monthly vulnerability disclosures have more than doubled in the first eight months of 2026, from 5,045 in January to 10,740 in August. <a href="https://www.first.org/newsroom/releases/20260615">FIRST’s midyear forecast</a> projected about 66,000 CVEs for the year. The count clearly tells how much information defenders have to sort through, but how do they know which reports are reproducible or which affect the systems they run.</p>

<p><a href="https://red.anthropic.com/2026/cvd/">Anthropic’s disclosure dashboard</a> reported 37,966 candidate findings as of November 2, of which external reviewers assessed 6,376 and confirmed 6,009 as valid. Anthropic disclosed 5,087 findings, and 629 were known to have been patched upstream. Similarly, <a href="https://www.microsoft.com/en-us/security/blog/2026/11/11/lessons-from-59-linux-kernel-bug-reports/">Microsoft’s FORGE Lab</a> counted 26,502 raw findings, 11,769 screened candidates and 621 cases with proof-of-concept evidence. It submitted 59 public reports upstream and recorded 33 CVEs, with working local privilege-escalation exploits confirmed for eight cases. The programs count different stages, so these are not comparable success rates, but both show how much evidence separates an initial observation from a report someone can act on.</p>

<p>At Prescera, we are building models and agents for vulnerability research, and every vulnerability we report comes with a proof of vulnerability (PoV), a minimal, reproducible demonstration that a security property fails. Our vulnerability research agent can investigate many candidates, but it reports a vulnerability only once it has a PoV for the failure.</p>

<p>Our team found and <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">fixed</a> a use-after-free read in the Linux kernel’s Bluetooth L2CAP receive path. Our <a href="https://lkml.indiana.edu/2611.1/16307.html">kernel report</a> records a four-byte read from memory that had already been freed, and the fix is present in <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/refs/tags/v7.4-rc4/net/bluetooth/l2cap_core.c">Linux 7.4-rc4</a>.</p>

<p>In this article, we will explain how L2CAP held on to that buffer after handing it off, how we verified the failure, and how our patch fixed it.</p>

## The problem: L2CAP kept a reference to a freed buffer

<p>The Logical Link Control and Adaptation Protocol (L2CAP) carries data for higher-level Bluetooth protocols. In Enhanced Credit Based Flow Control (ECRED), credits tell the peer how many more frames it may send, so that incoming data does not overrun the receiver’s capacity. An upper-layer message, called a service data unit (SDU), may span multiple frames, and L2CAP holds the incomplete message until reassembly finishes. In Linux, the channel’s <code>chan-&gt;sdu</code> field points to the socket buffer (<code>sk_buff</code>) that holds this message, while separate fields track the last fragment and the expected total length, as our <a href="https://lkml.indiana.edu/2611.1/16307.html">kernel report</a> describes.</p>

<p>The <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/ce60b9231b66">credit calculation</a> reads the length of any pending SDU from <code>chan-&gt;sdu</code>. When the available receive space is known, it subtracts that pending length, grants no credits if nothing is left, and otherwise rounds the remaining space up to a number of frames using the maximum frame payload size. A non-null <code>chan-&gt;sdu</code> therefore tells the calculation that reassembly is still in progress, and the code assumes that the buffer it points to is still allocated. As our <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">patch rationale</a> explains, the multi-frame receive path broke both assumptions between handing off the message and clearing the pointer.</p>

## The bug in the receive path

<ol>
<li><strong>Reassembly completed.</strong> The multi-frame receive path, <code>l2cap_ecred_data_rcv()</code>, finished assembling the message and passed it to <code>l2cap_ecred_recv()</code> while <code>chan-&gt;sdu</code> still pointed to it, and it cleared <code>chan-&gt;sdu</code> only after that call returned.</li>
<li><strong>The receiver consumed the buffer.</strong> <code>l2cap_ecred_recv()</code> hands the message to the receive callback of the protocol using the channel, which in our test was 6LoWPAN, the adaptation layer for carrying IPv6 over Bluetooth Low Energy. In our test, 6LoWPAN delivered the message and freed the socket buffer before it returned success, and this is the free the KASAN trace records. As the maintainer pointed out in review, 6LoWPAN can also free the buffer on one of its error paths, while on its other error paths it leaves the buffer for L2CAP to free.</li>
<li><strong>Credit bookkeeping used the old reference.</strong> After the callback returned success, <code>l2cap_ecred_recv()</code> updated the receive credits before control went back to the code that clears the reassembly state. The credit helper <code>l2cap_le_rx_credits()</code> found <code>chan-&gt;sdu</code> still set and read <code>chan-&gt;sdu-&gt;len</code> from the freed buffer, as our <a href="https://lkml.indiana.edu/2611.1/16307.html">kernel report</a> and <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">patch</a> show.</li>
</ol>

<div class="l2-figwrap"><svg class="l2-fig" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 664" width="1200" height="664" role="img" aria-label="Three steps: L2CAP reassembles a message, 6LoWPAN frees the buffer, then L2CAP reads the freed buffer length through the stale channel pointer.">
<rect class="l2-bg" width="1200" height="664"/>
<text class="l2-eb" x="56" y="62">FIGURE 1 · BUFFER LIFETIME</text>
<text class="l2-h" x="56" y="104">How the buffer was read after it was freed</text>
<line class="l2-rule" x1="56" y1="130" x2="1144" y2="130"/>
<g id="f1s1" class="l2-f1step" tabindex="0" role="button" aria-label="Step 1: reassembly completes"><rect class="l2-card" x="56" y="156" width="336" height="440" rx="14"/>
<text class="l2-mo" x="80" y="194">STEP 1</text>
<rect class="l2-chip" x="80" y="212" width="288" height="66" rx="10"/>
<text class="l2-ml" x="96" y="236">L2CAP CHANNEL</text>
<text class="l2-mw" x="96" y="262">chan-&gt;sdu</text>
<circle cx="322" cy="257" r="5" fill="#CFCFCF"/>
<path class="l2-ln" d="M322 262 V312" stroke="#8A8A8A"/>
<path d="M316 306 L322 316 L328 306" fill="none" stroke="#8A8A8A" stroke-width="1.5"/>
<rect x="80" y="316" width="288" height="96" rx="10" fill="#1C1C1C" stroke="#4A4A4A"/>
<text class="l2-ml" x="96" y="340">SOCKET BUFFER</text>
<g opacity="1"><rect x="96" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="124" y="380" text-anchor="middle">frag 1</text></g>
<g opacity="1"><rect x="158" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="186" y="380" text-anchor="middle">frag 2</text></g>
<g opacity="1"><rect x="220" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="248" y="380" text-anchor="middle">frag 3</text></g>
<g opacity="1"><rect x="292" y="358" width="60" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="322" y="380" text-anchor="middle">len</text></g>
<rect class="l2-chip" x="80" y="434" width="288" height="42" rx="21"/>
<text class="l2-mw" x="224" y="460" text-anchor="middle">l2cap_ecred_data_rcv()</text>
<path d="M224 412 V434" stroke="#4A4A4A" stroke-width="1.5"/>
<text class="l2-t" x="80" y="518">Reassembly completes</text>
<text class="l2-s" x="80" y="546">The fragments now form one message,</text>
<text class="l2-s" x="80" y="567">but the channel still marks it as pending.</text>
</g>
<g id="f1s2" class="l2-f1step" tabindex="0" role="button" aria-label="Step 2: 6LoWPAN frees the buffer"><rect class="l2-card" x="432" y="156" width="336" height="440" rx="14"/>
<text class="l2-mo" x="456" y="194">STEP 2</text>
<rect class="l2-chip" x="456" y="212" width="288" height="66" rx="10"/>
<text class="l2-ml" x="472" y="236">L2CAP CHANNEL</text>
<text class="l2-mw" x="472" y="262">chan-&gt;sdu</text>
<text class="l2-mo" x="562" y="262">still set</text>
<circle cx="698" cy="257" r="5" fill="#CFCFCF"/>
<path class="l2-ln" d="M698 262 V312" stroke="#8A8A8A"/>
<path d="M692 306 L698 316 L704 306" fill="none" stroke="#8A8A8A" stroke-width="1.5"/>
<rect x="456" y="316" width="288" height="96" rx="10" fill="none" stroke="#555555" stroke-dasharray="5 5"/>
<text class="l2-ml" x="472" y="340">SOCKET BUFFER</text>
<text class="l2-mo" x="594" y="340">· FREED</text>
<g class="l2-fade" opacity="0.28"><rect x="472" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="500" y="380" text-anchor="middle">frag 1</text></g>
<g class="l2-fade" opacity="0.28"><rect x="534" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="562" y="380" text-anchor="middle">frag 2</text></g>
<g class="l2-fade" opacity="0.28"><rect x="596" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="624" y="380" text-anchor="middle">frag 3</text></g>
<g class="l2-fade" opacity="0.28"><rect x="668" y="358" width="60" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="698" y="380" text-anchor="middle">len</text></g>
<rect class="l2-chip" x="456" y="434" width="288" height="42" rx="21"/>
<text class="l2-mw" x="600" y="460" text-anchor="middle">6LoWPAN receive callback</text>
<path d="M600 412 V434" stroke="#4A4A4A" stroke-width="1.5"/>
<text class="l2-t" x="456" y="518">6LoWPAN consumes the buffer</text>
<text class="l2-s" x="456" y="546">On successful delivery, 6LoWPAN</text>
<text class="l2-s" x="456" y="567">frees the buffer before it returns.</text>
</g>
<g id="f1s3" class="l2-f1step" tabindex="0" role="button" aria-label="Step 3: the credit check reads freed memory"><rect class="l2-card" x="808" y="156" width="336" height="440" rx="14"/>
<text class="l2-mo" x="832" y="194">STEP 3</text>
<rect class="l2-chip" x="832" y="212" width="288" height="66" rx="10"/>
<text class="l2-ml" x="848" y="236">L2CAP CHANNEL</text>
<text class="l2-mw" x="848" y="262">chan-&gt;sdu</text>
<text class="l2-mo" x="938" y="262">still set</text>
<circle cx="1074" cy="257" r="5" fill="#E8703A"/>
<path class="l2-lo l2-draw" pathLength="1" d="M1074 262 V352"/>
<path d="M1068 346 L1074 356 L1080 346" fill="none" stroke="#E8703A" stroke-width="2"/>
<rect x="832" y="316" width="288" height="96" rx="10" fill="none" stroke="#555555" stroke-dasharray="5 5"/>
<text class="l2-ml" x="848" y="340">SOCKET BUFFER</text>
<text class="l2-mo" x="970" y="340">· FREED</text>
<g opacity="0.28"><rect x="848" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="876" y="380" text-anchor="middle">frag 1</text></g>
<g opacity="0.28"><rect x="910" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="938" y="380" text-anchor="middle">frag 2</text></g>
<g opacity="0.28"><rect x="972" y="358" width="56" height="34" rx="6" fill="#2A2A2A" stroke="#4A4A4A"/><text class="l2-m" x="1000" y="380" text-anchor="middle">frag 3</text></g>
<rect x="1044" y="358" width="60" height="34" rx="6" fill="rgba(232,112,58,.16)" stroke="#E8703A" stroke-width="1.5"/><text class="l2-mo" x="1074" y="380" text-anchor="middle">len</text>
<rect class="l2-hot" x="832" y="434" width="288" height="42" rx="21"/>
<text class="l2-mo" x="976" y="460" text-anchor="middle">l2cap_le_rx_credits()</text>
<path d="M976 412 V434" stroke="#E8703A" stroke-width="1.5"/>
<text class="l2-t" x="832" y="518">Credit check reads the old length</text>
<text class="l2-s" x="832" y="546">The helper sees <tspan font-family="DM Mono, monospace" font-size="15">chan-&gt;sdu</tspan> is set and</text>
<text class="l2-s" x="832" y="567">reads len from memory that was freed.</text>
</g>
<path class="l2-f1a" id="f1a1" d="M404 364 L424 364 M418 358 L424 364 L418 370" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
<path class="l2-f1a" id="f1a2" d="M780 364 L800 364 M794 358 L800 364 L794 370" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
<text class="l2-sm" x="56" y="636"><tspan fill="#CFCFCF">SDU</tspan> (service data unit): one complete upper-layer message.   <tspan fill="#CFCFCF">Credits</tspan>: how many more frames the peer may send.</text>
</svg><div class="l2-fctl" id="f1c" hidden><span class="l2-hint"><span class="l2-hv">Hover over</span><span class="l2-tp">Tap</span> a step to see it happen.</span></div></div>

<p class="l2-cap">Figure 1. In the 6LoWPAN receive path we tested, the callback frees the reassembled buffer before L2CAP’s credit bookkeeping reads its length.</p>

<p>The bug was an ordering error, not a race in the reported 6LoWPAN test: the callback freed the buffer and the same receive worker subsequently read it. A message delivered in one frame already bypassed the reassembly state, so the credit helper saw no pending SDU on that path. The difference was not the contents of the message, but whether L2CAP still advertised ownership of a buffer when the credit calculation ran. <a href="https://lkml.indiana.edu/2611.1/16307.html">Kernel report</a></p>

## Testing the bug and the fix

<p>We confirmed the failure with <a href="https://docs.kernel.org/dev-tools/kasan.html">Kernel Address Sanitizer (KASAN)</a>, which reports any read of memory the kernel has already freed. The trace shows <code>l2cap_le_rx_credits()</code> reading four bytes from a buffer that the 6LoWPAN receive path had freed a moment earlier, and it places that read 112 bytes into the freed 240-byte socket-buffer object, which is where we expect the buffer's length field to sit. Because KASAN records both the free and the later read, the trace shows that the credit code was reading memory that no longer belonged to it, and not just computing an odd credit count from a valid buffer. <a href="https://lkml.indiana.edu/2611.1/16307.html">Kernel report</a> · <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">Patch trace</a></p>

<p>The <a href="https://lkml.indiana.edu/2611.1/16307.html">public report</a> records the same failure on Linux 7.3.1 and on a networking-tree build based on 7.4-rc1, and our test archive adds a matching KASAN trace from a mainline 7.4-rc3 build. During the original automated testing, the same KASAN report appeared 19 times over eight hours, as noted in the <a href="https://lkml.indiana.edu/2611.1/16335.html">patch submission</a>, separately from the controlled before-and-after comparison. These traces show that the bug was not a one-off in a single build, although they do not tell us every kernel version it affects.</p>

<p>We ran two tests. The first compares the vulnerable and patched kernels, and the second checks that the other receive path we changed still reassembles messages correctly.</p>

<div class="l2-tw"><table>
<thead>
<tr>
<th>Test</th>
<th>Recorded result</th>
<th>What it establishes</th>
</tr>
</thead>
<tbody>
<tr>
<td>6LoWPAN over ECRED on a 7.4-rc1-based build</td>
<td>KASAN reported the invalid read in all four unpatched runs and in neither of the two patched runs, as recorded in the <a href="https://lkml.indiana.edu/2611.1/16335.html">patch submission</a>.</td>
<td>The patch stops the invalid read under the same receive workload.</td>
</tr>
<tr>
<td>Segmented receive on an Enhanced Retransmission Mode (ERTM) channel</td>
<td>In a separate patched run, kernel probes counted 14 entries into reassembly and six receive callbacks, with no KASAN report.</td>
<td>The second changed path still delivers reassembled messages, although this run did not reproduce the use-after-free on that path.</td>
</tr>
</tbody>
</table></div>

<p>Our <a href="https://lkml.indiana.edu/2611.1/16307.html">earlier bug report</a> counted three failing runs and two clean runs, and the patch submission later recorded four failing runs, so we report each count with its source rather than adding them together. Both kernels booted from the same unmodified disk image and ran the same receive workload, and the patch was the only difference between them, which means the clean patched runs did not come from a channel that failed to open or a test that stopped early.</p>

<p>We ran these tests on a virtual Bluetooth controller with 6LoWPAN enabled, so they show the bug in a lab and not an over-the-air attack. We did not see a crash without KASAN in any of these runs. The freed value only fed a credit calculation and was never copied out of the kernel, and the tests showed neither a leak of freed memory nor code execution.</p>

<div class="l2-figwrap"><svg class="l2-fig" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 736" width="1200" height="736" role="img" aria-label="KASAN recorded a four-byte read at byte 112 of a freed 240-byte socket buffer object. Three unpatched runs showed the read, two patched runs showed no KASAN report, and the fix is in Linux 7.4-rc4.">
<rect class="l2-bg" width="1200" height="736"/>
<text class="l2-eb" x="56" y="62">FIGURE 2 · EVIDENCE</text>
<text class="l2-h" x="56" y="104">KASAN trace and test results</text>
<line class="l2-rule" x1="56" y1="130" x2="1144" y2="130"/>
<rect class="l2-card" x="56" y="156" width="1088" height="204" rx="14"/>
<text class="l2-ml" x="88" y="190">WHAT KASAN RECORDED</text>
<text class="l2-s" x="88" y="218">A four-byte read in <tspan font-family="DM Mono, monospace" font-size="15" fill="#EEEEEE">l2cap_le_rx_credits()</tspan>, from an object that the 6LoWPAN receive path had already freed.</text>
<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#262626" stroke-width="3"/></pattern></defs>
<rect x="88" y="244" width="1024" height="48" rx="6" fill="url(#hatch)" stroke="#555" stroke-dasharray="5 5"/>
<text class="l2-m" x="104" y="273">freed sk_buff metadata · 240 bytes</text>
<g class="l2-tipt" tabindex="0" data-tip="KASAN: invalid read of size 4 in l2cap_le_rx_credits(), 112 bytes into a freed 240-byte socket-buffer object. The 6LoWPAN receive path had freed it a moment earlier." id="f2mark" data-below=""><rect x="565.9" y="238" width="17.1" height="60" rx="3" fill="#E8703A"/><rect class="l2-hit" x="536" y="226" width="76" height="84"/></g>
<line x1="88.0" y1="298" x2="88.0" y2="310" stroke="#555"/><text class="l2-m" x="88.0" y="330" text-anchor="start">byte 0</text>
<line x1="1112.0" y1="298" x2="1112.0" y2="310" stroke="#555"/><text class="l2-m" x="1112.0" y="330" text-anchor="end">byte 240</text>
<line x1="574.4" y1="298" x2="574.4" y2="310" stroke="#E8703A"/><text class="l2-mo" x="574.4" y="330" text-anchor="middle">byte 112 · sk_buff.len · 4-byte read</text>
<g class="l2-tipt" tabindex="0" data-tip="These counts come from the bug report. The later patch submission recorded four unpatched runs, all with the invalid read. We keep the two counts separate rather than adding them."><rect class="l2-card" x="56" y="384" width="532" height="188" rx="14"/>
<text class="l2-ml" x="88" y="418">UNPATCHED BUILD</text>
<text class="l2-big" x="88" y="482" fill="#E8703A">3</text>
<text class="l2-t" x="136" y="462">Unpatched runs</text>
<text class="l2-s" x="136" y="484">KASAN flagged the invalid read each time.</text>
<g class="l2-tipt" tabindex="0" data-tip="Unpatched run 1 of 3: KASAN reported the invalid read in l2cap_le_rx_credits()."><rect class="l2-hot" x="88" y="516" width="144" height="34" rx="17"/><text class="l2-mo" x="160" y="538" text-anchor="middle">run 1 · read</text></g>
<g class="l2-tipt" tabindex="0" data-tip="Unpatched run 2 of 3: KASAN reported the invalid read in l2cap_le_rx_credits()."><rect class="l2-hot" x="244" y="516" width="144" height="34" rx="17"/><text class="l2-mo" x="316" y="538" text-anchor="middle">run 2 · read</text></g>
<g class="l2-tipt" tabindex="0" data-tip="Unpatched run 3 of 3: KASAN reported the invalid read in l2cap_le_rx_credits()."><rect class="l2-hot" x="400" y="516" width="144" height="34" rx="17"/><text class="l2-mo" x="472" y="538" text-anchor="middle">run 3 · read</text></g>
</g>
<g class="l2-tipt" tabindex="0" data-tip="Also from the bug report. The patch submission likewise recorded two patched runs with no KASAN report."><rect class="l2-card" x="612" y="384" width="532" height="188" rx="14"/>
<text class="l2-ml" x="644" y="418">PATCHED BUILD</text>
<text class="l2-big" x="644" y="482" fill="#8CC7A9">2</text>
<text class="l2-t" x="692" y="462">Patched runs</text>
<text class="l2-s" x="692" y="484">No KASAN report under the same workload.</text>
<g class="l2-tipt" tabindex="0" data-tip="Patched run 1 of 2: no KASAN report. Same disk image and receive workload as the unpatched runs."><rect class="l2-ok" x="644" y="516" width="144" height="34" rx="17"/><text class="l2-mg" x="716" y="538" text-anchor="middle">run 1 · clean</text></g>
<g class="l2-tipt" tabindex="0" data-tip="Patched run 2 of 2: no KASAN report. Same disk image and receive workload as the unpatched runs."><rect class="l2-ok" x="800" y="516" width="144" height="34" rx="17"/><text class="l2-mg" x="872" y="538" text-anchor="middle">run 2 · clean</text></g>
</g>
<text class="l2-sm" x="56" y="600">Same virtual-machine image and receive workload on both builds, and the test completed each time.</text>
<rect class="l2-ok" x="56" y="622" width="1088" height="60" rx="12"/>
<text class="l2-mg" x="84" y="657">FIXED UPSTREAM</text><text class="l2-t" x="230" y="658">The L2CAP change is present in the Linux 7.4-rc4 source.</text>
<text class="l2-sm" x="56" y="714">Run counts from the bug report summary. The patch submission records four failing and two clean runs; the two counts are not combined.</text>
</svg><div class="l2-tip" id="f2tip" role="tooltip" hidden></div><div class="l2-fctl" id="f2c" hidden><span class="l2-hint"><span class="l2-hv">Hover over</span><span class="l2-tp">Tap</span> the orange mark, a run or a count for details.</span></div></div>

<p class="l2-cap">Figure 2. This figure uses the run count from our <a href="https://lkml.indiana.edu/2611.1/16307.html">bug report</a>. The <a href="https://lkml.indiana.edu/2611.1/16335.html">patch submission</a> records its own run count, which we keep separate.</p>

## The patch

<p>Our <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">patch</a> changes two places in <code>l2cap_core.c</code>.</p>

<ul>
<li>First, the ECRED completion path in <code>l2cap_ecred_data_rcv()</code>, where we found the bug.</li>
<li>Second, <code>l2cap_reassemble_sdu()</code>, which completes segmented messages on other channel types such as ERTM.</li>
</ul>

<p>ERTM channels do not send LE credits, but as our <a href="https://lkml.indiana.edu/2611.1/16335.html">patch submission</a> explains, the credit helper still reads <code>chan-&gt;sdu-&gt;len</code> before it checks the channel mode and then throws the result away. BNEP can free the buffer from another thread on that path, so the same stale pointer can be read there too. We fixed the ERTM path because the code makes the same ordering mistake, although our controlled ERTM run did not reproduce the use-after-free.</p>

<p>After <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">the change</a>, both completion paths save a pointer to the finished buffer in a local variable, clear the channel's buffer pointer, last-fragment pointer and expected length, and only then call the receive code. When the callback accepts the buffer, L2CAP no longer holds any reference to it and has nothing left to clean up afterwards. When the callback rejects it, L2CAP frees the buffer through the local pointer, which is the same cleanup the old error path already performed.</p>

<div class="l2-figwrap"><svg class="l2-fig" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 668" width="1200" height="668" role="img" aria-label="Before the patch, L2CAP delivers the buffer and updates credits before clearing reassembly state, so the pointer outlives the buffer. After the patch, it clears that state first.">
<rect class="l2-bg" width="1200" height="668"/>
<text class="l2-eb" x="56" y="62">FIGURE 3 · THE PATCH</text>
<text class="l2-h" x="56" y="104">Order of steps before and after the patch</text>
<line class="l2-rule" x1="56" y1="130" x2="1144" y2="130"/>
<g id="f3b" class="l2-f3half" tabindex="0" role="button" aria-label="Show the order before the patch"><rect class="l2-hit" x="40" y="140" width="1120" height="236"/><text class="l2-mo" x="56" y="170">BEFORE THE PATCH</text>
<rect class="l2-chip" x="260" y="190" width="280" height="68" rx="10"/>
<text class="l2-m" x="278" y="218">1</text><text class="l2-t" x="302" y="218">Deliver the message</text><text class="l2-s" x="302" y="242">6LoWPAN frees the buffer</text>
<path d="M544 224 L558 224 M551.9 227.4 L558 224 L551.9 220.6" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
<rect class="l2-hot" x="562" y="190" width="280" height="68" rx="10"/>
<text class="l2-mo" x="580" y="218">2</text><text class="l2-t" x="604" y="218">Update receive credits</text><text class="l2-s" x="604" y="242">Reads len from freed memory</text>
<path d="M846 224 L860 224 M853.9 227.4 L860 224 L853.9 220.6" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
<rect class="l2-chip" x="864" y="190" width="280" height="68" rx="10"/>
<text class="l2-m" x="882" y="218">3</text><text class="l2-t" x="906" y="218">Clear reassembly state</text><text class="l2-s" x="906" y="242">Runs after the read</text>
<text class="l2-m" x="56" y="297">buffer alive</text>
<line class="l2-bar" pathLength="1" x1="260" y1="293" x2="470" y2="293" stroke="#8A8A8A" stroke-width="10" stroke-linecap="round"/>
<text class="l2-sm" x="482" y="298">freed by 6LoWPAN</text>
<text class="l2-m" x="56" y="333">chan->sdu set</text>
<line class="l2-bar" pathLength="1" x1="260" y1="329" x2="470" y2="329" stroke="#8A8A8A" stroke-width="10" stroke-linecap="round"/>
<line class="l2-bar" pathLength="1" x1="470" y1="329" x2="960" y2="329" stroke="#E8703A" stroke-width="10" stroke-linecap="round"/>
<text class="l2-sm" x="974" y="334">cleared</text>
<text class="l2-mo" x="715" y="350" text-anchor="middle">pointer outlives the buffer</text>
</g>
<line class="l2-rule" x1="56" y1="380" x2="1144" y2="380"/>
<g id="f3a" class="l2-f3half" tabindex="0" role="button" aria-label="Show the order after the patch"><rect class="l2-hit" x="40" y="388" width="1120" height="224"/><text class="l2-mg" x="56" y="418">AFTER THE PATCH</text>
<rect class="l2-ok" x="260" y="438" width="280" height="68" rx="10"/>
<text class="l2-mg" x="278" y="466">1</text><text class="l2-t" x="302" y="466">Clear reassembly state</text><text class="l2-s" x="302" y="490">Buffer kept in a local variable</text>
<path d="M544 472 L558 472 M551.9 475.4 L558 472 L551.9 468.6" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
<rect class="l2-chip" x="562" y="438" width="280" height="68" rx="10"/>
<text class="l2-m" x="580" y="466">2</text><text class="l2-t" x="604" y="466">Deliver the message</text><text class="l2-s" x="604" y="490">6LoWPAN takes ownership</text>
<path d="M846 472 L860 472 M853.9 475.4 L860 472 L853.9 468.6" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
<rect class="l2-ok" x="864" y="438" width="280" height="68" rx="10"/>
<text class="l2-mg" x="882" y="466">3</text><text class="l2-t" x="906" y="466">Update receive credits</text><text class="l2-s" x="906" y="490">No pending message to count</text>
<text class="l2-m" x="56" y="545">buffer alive</text>
<line class="l2-bar" pathLength="1" x1="260" y1="541" x2="770" y2="541" stroke="#8A8A8A" stroke-width="10" stroke-linecap="round"/>
<text class="l2-sm" x="782" y="546">handed to 6LoWPAN</text>
<text class="l2-m" x="56" y="581">chan->sdu set</text>
<line class="l2-bar" pathLength="1" x1="260" y1="577" x2="470" y2="577" stroke="#8CC7A9" stroke-width="10" stroke-linecap="round"/>
<text class="l2-mg" x="482" y="582">cleared before the handoff</text>
</g>
<text class="l2-sm" x="56" y="642">The credit formula is unchanged. It now sees the same empty reassembly state as a message that arrived in a single frame.</text>
</svg><div class="l2-fctl" id="f3c" hidden><span class="l2-hint"><span class="l2-hv">Hover over</span><span class="l2-tp">Tap</span> the before or after half to see when <code>chan-&gt;sdu</code> is cleared.</span></div></div>

<p class="l2-cap">Figure 3. Our <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">patch</a> moves the reassembly cleanup ahead of the receive callback, so the credit bookkeeping finds no pending SDU to count after delivery.</p>

<p>Clearing the reassembly state first also gives the credit calculation the right input, and the arithmetic itself does not change. Once an SDU is complete it is no longer being reassembled, so there are no pending reassembly bytes left to subtract. If the receiver queues the message, the socket’s receive-buffer accounting already includes it, and subtracting the old reassembly length again would count it twice and grant the peer too few credits. If the receiver consumes the message, as 6LoWPAN does on success, the message takes up no receive space at all. In both cases the credit code now sees the same empty reassembly state that the single-frame path already uses, as our <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">patch rationale</a> explains.</p>

<p>Review led to two corrections, and neither needed a new version of the patch. First, the maintainer added the <code>Fixes:</code> tag that points to <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/ce60b9231b66">the earlier change that based LE flow credits on receive-buffer space</a>, and the <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">merged commit</a> carries it. Second, our patch description said the 6LoWPAN callback “frees the skb outright”. In fact the callback consumes the buffer on its success path, frees it on one error path and leaves it for the caller on the others. In the same thread we explained why freeing a rejected buffer in the new completion code cannot free it twice: the code it replaces already performed that same cleanup.</p>

<p>A <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/0d8f6981f55e28d8fac703bbd0e29bd9496c8b5b">separate upstream 6LoWPAN commit</a> fixed a related problem in the 6LoWPAN receive callback. Before that commit, the callback could free the buffer and still return an error to L2CAP, so L2CAP could try to free a buffer it no longer held. Now the callback consumes the buffer and returns success to L2CAP on every path, and it counts packet-processing drops in its own drop counter. Both fixes are in the Linux 7.4-rc4 <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/refs/tags/v7.4-rc4/net/bluetooth/l2cap_core.c">L2CAP source</a> and <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/refs/tags/v7.4-rc4/net/bluetooth/6lowpan.c">6LoWPAN source</a>, which confirms the upstream code but does not tell us which distribution kernels include either change.</p>

## Prescera's verification method: vulnerability research agent (VRA)

<p>In our early experiments on recently patched kernel bugs, source code alone did not reliably lead models to reproduce the reported failures, because the models were missing the context and the runtime feedback that kernel bugs like this one require. We built our vulnerability research agent to add both. It uses models such as Claude Sonnet 5, Opus 5 and GLM 5.3 for reasoning, and it combines them with static analysis, which traces how inputs and references flow from an externally reachable entry point to a potentially unsafe memory access, and with directional verification, which tests a hypothesis’s predicted effects against observations from an instrumented run. The agent uses that feedback to revise or discard hypotheses, and a verifier checks the reasoning behind discarded ones. Alongside the agent, we are training our own models for vulnerability research, and we plan to release them in the coming months.</p>

<div class="l2-figwrap"><svg class="l2-fig" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 520" width="1200" height="520" role="img" aria-label="Static analysis informs a hypothesis, which directional verification tests against an instrumented run. Evidence that fits goes to proof verification and becomes a proof of vulnerability; a mismatch sends the hypothesis back for reassessment.">
<rect class="l2-bg" width="1200" height="520"/>
<text class="l2-eb" x="56" y="62">FIGURE 4 · VERIFICATION METHOD</text>
<text class="l2-h" x="56" y="104">How the vulnerability research agent checks a candidate</text>
<line class="l2-rule" x1="56" y1="130" x2="1144" y2="130"/>
<g id="v-st" class="l2-v4 l2-vstage" tabindex="0" role="button" data-x="Traces how inputs and references flow from an externally reachable entry point to a potentially unsafe memory access."><rect class="l2-chip" x="56" y="170" width="184" height="132" rx="12"/>
<text class="l2-t" x="74" y="204" >Static analysis</text>
<text class="l2-s" x="74" y="240">Maps how values and</text>
<text class="l2-s" x="74" y="260">references move.</text>
</g>
<g id="v-a1" class="l2-v4"><path d="M246 236.0 L276 236.0 M269.9 239.4 L276 236.0 L269.9 232.6" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
</g>
<g id="v-hy" class="l2-v4 l2-vstage" tabindex="0" role="button" data-x="A predicted failure, together with the effects it should have if it is real."><rect class="l2-chip" x="282" y="170" width="184" height="132" rx="12"/>
<text class="l2-t" x="300" y="204" >Hypothesis</text>
<text class="l2-s" x="300" y="240">A predicted failure</text>
<text class="l2-s" x="300" y="260">and its effects.</text>
</g>
<g id="v-a2" class="l2-v4"><path d="M472 236.0 L502 236.0 M495.9 239.4 L502 236.0 L495.9 232.6" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
</g>
<g id="v-dv" class="l2-v4 l2-vstage" tabindex="0" role="button" data-x="Tests the hypothesis’s predicted effects against observations from an instrumented run. Evidence that fits moves forward; a mismatch goes back."><rect class="l2-chip" x="508" y="170" width="184" height="132" rx="12"/>
<text class="l2-t" x="526" y="204" >Directional</text>
<text class="l2-t" x="526" y="226" >verification</text>
<text class="l2-s" x="526" y="262">Tests predictions in</text>
<text class="l2-s" x="526" y="282">an instrumented run.</text>
</g>
<g id="v-a3" class="l2-v4"><path d="M698 236.0 L728 236.0 M721.9 239.4 L728 236.0 L721.9 232.6" stroke="#8CC7A9" stroke-width="1.5" fill="none"/>
</g>
<g id="v-pv" class="l2-v4 l2-vstage" tabindex="0" role="button" data-x="Checks that the evidence actually shows the predicted failure."><rect class="l2-chip" x="734" y="170" width="184" height="132" rx="12"/>
<text class="l2-t" x="752" y="204" >Proof</text>
<text class="l2-t" x="752" y="226" >verification</text>
<text class="l2-s" x="752" y="262">Checks the evidence</text>
<text class="l2-s" x="752" y="282">shows the failure.</text>
</g>
<g id="v-a4" class="l2-v4"><path d="M924 236.0 L954 236.0 M947.9 239.4 L954 236.0 L947.9 232.6" stroke="#6A6A6A" stroke-width="1.5" fill="none"/>
</g>
<g id="v-po" class="l2-v4 l2-vstage" tabindex="0" role="button" data-x="A minimal, reproducible demonstration that a security property fails. The agent reports a vulnerability only once it has one."><rect class="l2-hot" x="960" y="170" width="184" height="132" rx="12"/>
<text class="l2-t" x="978" y="204" fill="#E8703A">Proof of</text>
<text class="l2-t" x="978" y="226" fill="#E8703A">vulnerability</text>
<text class="l2-s" x="978" y="262">Minimal and</text>
<text class="l2-s" x="978" y="282">reproducible.</text>
</g>
<g id="v-fi" class="l2-v4"><text class="l2-mg" x="713" y="222" text-anchor="middle">fits</text>
</g>
<g id="v-re" class="l2-v4 l2-vstage" tabindex="0" role="button" data-x="The agent uses the run’s feedback to revise the hypothesis or discard it."><rect class="l2-chip" x="279" y="380" width="419" height="86" rx="12"/>
<text class="l2-t" x="299" y="414">Reassess</text><text class="l2-s" x="299" y="440">Revise the hypothesis, or discard it.</text>
</g>
<g id="v-mm" class="l2-v4"><path d="M600 304 L600 378 M596.6 371.9 L600 378 L603.4 371.9" stroke="#E8703A" stroke-width="2" fill="none"/>
<text class="l2-mo" x="612" y="348">mismatch</text>
</g>
<g id="v-rv" class="l2-v4"><path d="M377 378 L377 306 M380.4 312.1 L377 306 L373.6 312.1" stroke="#8A8A8A" stroke-width="1.5" fill="none"/>
<text class="l2-m" x="389" y="348">revise</text>
</g>
<g id="v-vf" class="l2-v4 l2-vstage" tabindex="0" role="button" data-x="A separate verifier checks the reasoning behind discarded hypotheses, so a real bug is not dropped by mistake."><rect x="740" y="380" width="404" height="86" rx="12" fill="none" stroke="#4A4A4A" stroke-dasharray="5 5"/>
<text class="l2-ml" x="762" y="412">SEPARATE VERIFIER</text><text class="l2-s" x="762" y="440">Checks the reasoning behind discarded hypotheses.</text>
</g>
<g id="v-dl" class="l2-v4"><line x1="698" y1="423" x2="740" y2="423" stroke="#4A4A4A" stroke-dasharray="4 4"/>
</g>
</svg><div class="l2-fctl" id="f4c" hidden><span class="l2-hint" id="f4t" aria-live="polite"></span></div></div>

<p class="l2-cap">Figure 4. This is Prescera’s general verification method, not a record of which agent components were used for this Bluetooth finding.</p>

<p>In its first Linux kernel work, the agent found 12 previously unknown vulnerabilities and produced a PoV for each one. For this case, the evidence is concrete. Our <a href="https://lkml.indiana.edu/2611.1/16307.html">kernel report</a> shows in the source where L2CAP kept a pointer to a buffer it had already handed off, the KASAN trace shows the invalid read, and the matched runs in our <a href="https://lkml.indiana.edu/2611.1/16335.html">patch email</a> show that the same workload produced no KASAN report once the patch was applied.</p>

## Prioritising fixes for chained vulnerabilities

<p>With <a href="https://www.first.org/newsroom/releases/20260615">tens of thousands of CVEs</a> expected this year, defenders cannot fix everything at once, and we think attackers more often combine several smaller weaknesses than rely on a single critical bug. The useful question is therefore which weaknesses matter together. Answering it means identifying the conditions each step depends on, checking which protections remain in place, and finding where a fix or a configuration change would break the sequence. We are extending our vulnerability research agent to do that work, and we will hold each step of a chain to the same standard we use for a single bug, where a hypothesis counts only once a run confirms it.</p>

<p>A PoV establishes that a flaw exists under stated conditions, while an exploit establishes a specific security impact. Evidence for an attack chain has to show that multiple steps work together in the relevant environment and reach an outcome that the individual findings do not establish on their own. The L2CAP case is a PoV: it proved an invalid read and showed that the patched kernel produced no KASAN report under the same workload.</p>

<p>The <a href="https://lkml.indiana.edu/2611.1/16307.html">kernel report</a>, our <a href="https://lkml.indiana.edu/2611.1/16335.html">patch email</a> and the <a href="https://kernel.googlesource.com/pub/scm/linux/kernel/git/torvalds/linux/+/76248359ac32e97cd7d1bd55a4c94a2ad4009871">merged patch</a> document the evidence for this case.</p>
