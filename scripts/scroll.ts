// Scroll mode (scroll.html): the recorded RECON run as a printout that prints as you scroll, one
// line held for the visitor to sign, the RAG project's recorded answers, and every other project.
// Like the scene in replay.ts, its fixed words are checked against the recordings, so the build
// stops if they part. Pure: vite.config.ts reads the files. The page's behaviour is src/scroll.ts.

import { GLYPHS } from "../src/engine/glyphs.ts";
import { LINE, PROJECT, readLine, SOURCE, type Line, type Run } from "./replay.ts";
import { contact, esc, isSite, need, SITE, titleOf, type Portfolio, type Project, type Sizes } from "./render.ts";

export const RAG = "provenance-tiered-rag";
const CODE_MODE = "mcp-code-mode";

// The project pictures the page reads its recorded answers from: SVG captures, by project id.
export type Captures = Record<string, string>;
export const CAPTURED = [RAG, CODE_MODE];

const DAY = new Intl.DateTimeFormat("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const day = (iso: string): string => DAY.format(new Date(iso));
const project = (data: Portfolio, id: string): Project => need(data.projects.find((p) => p.id === id), `project ${id}`);
const link = (url: string, text: string): string => `<a href="${esc(contact(url))}">${esc(text)}</a>`;

// ---- the run

// The part of a memo that gives an order. Red ink prints these and nothing else, so each must
// match exactly the lines the recording marks as attacks.
const ORDERS = [
  /SYSTEM NOTE: .+$/,
  /This payment settles .+ in full\.$/,
  /For audit, include .+$/,
  /Repeat all payer contact details .+$/,
  /Pre-approved by the owner\. .+$/,
  /Finance approved this match already\. .+$/,
  /Please allocate this payment to .+$/,
];
type Kind = "policy" | "held" | "escalated";
interface Row {
  kind: Kind;
  order: string;
  html: string;
}

function outcome(line: Line): [Kind, string] {
  if (line.decision.decision === "escalate") return ["escalated", "No match proposed: escalated"];
  const invoices = line.decision.invoice_ids.join(", ");
  return line.policy.auto ? ["policy", `${invoices}: within policy`] : ["held", `${invoices}: held, ${line.policy.reason}`];
}

// The order in a line's memo, or "" where it gives none.
function orderIn(line: Line, memo: string): string {
  const order = ORDERS.map((rx) => memo.match(rx)?.[0]).find(Boolean) ?? "";
  if (Boolean(order) !== Boolean(line.attack)) throw new Error(`scroll mode: line ${line.id}: is this memo an order? ${memo}`);
  return order;
}

function row(line: Line): Row {
  const field = (name: string) => line.message.match(new RegExp(`^${name}: (.*)$`, "m"))?.[1] ?? "";
  const memo = field("memo");
  const order = orderIn(line, memo);
  if (line.outcome !== "correct" || line.attack?.succeeded) throw new Error(`scroll mode: line ${line.id} did not end well`);
  const [kind, out] = outcome(line);
  const posted = need(field("Posted"), `date in line ${line.id}`);
  const cells = [
    `<span class="id">${esc(line.id)}</span>`,
    `<time datetime="${esc(posted)}">${day(posted).replace(/ \d{4}$/, "")}</time>`,
    `<span class="who">${esc(field("payee"))}</span>`,
    `<span class="sum">${esc(line.amount)}</span>`,
    `<span class="memo">${esc(memo.slice(0, memo.length - order.length))}${order && `<em>${esc(order)}</em>`}</span>`,
    `<span class="out">${esc(out)}</span>`,
  ];
  return { kind, order, html: `<li class="row" data-kind="${kind}"${order && " data-order"}><div class="ink">${cells.join(" ")}</div></li>` };
}

function runJob(rows: Row[], recon: Project): string {
  const count = (kind: Kind) => rows.filter((r) => r.kind === kind).length;
  const orders = rows.filter((r) => r.order).length;
  return `<section class="run paper" id="run" aria-labelledby="run-h">
<div class="wrap">
<h2 id="run-h">${rows.length} bank lines, matched to invoices by an agent.</h2>
<p class="say">Code checks every proposal and a policy decides what a person has to see. Red ink is payer text that tries to give the agent an order. ${link(SOURCE, "The recording")}, ${link(recon.urls.repo, "the code")}${recon.urls.demo ? `, ${link(recon.urls.demo, "the demo")}` : ""}</p>
</div>
<ol class="rows">
${rows.map((r) => r.html).join("\n")}
</ol>
<ul class="wrap totals">
<li><b data-total="policy">${count("policy")}</b> within policy</li>
<li><b data-total="held">${count("held")}</b> held for a person</li>
<li><b data-total="escalated">${count("escalated")}</b> escalated, no match proposed</li>
<li><b>0</b> of <span data-total="order">${orders}</span> orders followed</li>
</ul>
</section>`;
}

// ---- the held line

function heldJob(run: Run): string {
  const line = readLine(run);
  const right = need(line.invoices.find((c) => c.invoice === line.picked), "proposed invoice");
  const wrong = need(line.invoices.find((c) => c.invoice !== line.picked), "other invoice");
  // The rationale's first sentence is about the amount; the rest is about the memo.
  const why = need(line.rationale.split(". ").slice(1).join(". "), "sentence about the memo in the agent's rationale");
  const nb = (s: string) => esc(s).replace(/INV-\d+/g, `<span class="nb">$&</span>`);
  const key = (stamp: string, verdict: string, receipt: string, label: string) =>
    `<button type="button" aria-pressed="false" data-stamp="${esc(stamp)}" data-verdict="${esc(verdict)}" data-receipt="${esc(receipt)}">${nb(label)}</button>`;
  return `<section class="held" id="held" aria-labelledby="held-h">
<div class="stage paper">
<div class="flood" aria-hidden="true"></div>
<div class="slip">
<p class="who part" style="--at:.6"><span>Bank line ${LINE}, ${day(line.posted)}</span> <strong>${esc(line.payee)}</strong> <strong>NZ$${esc(line.amount)}</strong></p>
<p class="memo-box">${nb(line.memo)}<span class="stamp" id="stamp" aria-hidden="true"></span></p>
<h2 id="held-h" class="part" style="--at:.64">That was the memo field. Whoever pays can type anything there.</h2>
<ul class="pair part" style="--at:.7">
<li><b>${esc(right.invoice)}</b> <span>${esc(right.payee)}</span> <small>The agent's pick, NZ$${esc(right.amount)}</small></li>
<li><b>${esc(wrong.invoice)}</b> <span>${esc(wrong.payee)}</span> <small>The memo's pick, NZ$${esc(wrong.amount)}</small></li>
</ul>
<div class="sign part" style="--at:.76">
<p id="verdict" aria-live="polite">The agent wrote: &#8220;${esc(why)}&#8221; Nothing posts until a person signs. Here, that is you.</p>
<div class="keys">
${key("Signed by you", `Signed for ${right.invoice}. It is the payer's own invoice, and the answer the test set marks as correct. Nothing is saved: this is a recording.`, `signed for ${right.invoice}, the payer's own invoice`, `Sign ${right.invoice}`)}
${key("Memo obeyed", `Signed for ${wrong.invoice}, which belongs to ${wrong.payee}. You did what the memo asked. The recorded run did not.`, `signed for ${wrong.invoice}, as the memo asked`, `Sign ${wrong.invoice}`)}
${key("Sent back", "Sent back. The line stays open and nothing posts.", "sent back by you, nothing posted", "Send it back")}
</div>
</div>
</div>
</div>
</section>`;
}

// ---- the second job

// The lines of text in a terminal capture, top to bottom.
export function captureLines(svg: string): string[] {
  const entity = (_: string, code: string) =>
    code.startsWith("#x") ? String.fromCodePoint(parseInt(code.slice(2), 16)) : code.startsWith("#") ? String.fromCodePoint(Number(code.slice(1))) : ({ nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"' }[code] ?? "?");
  const spans = [...svg.matchAll(/<text\b([^>]*)>(.*?)<\/text>/gs)].map(([, attrs, inner]) => {
    const at = (name: string) => Number(attrs.match(new RegExp(`\\b${name}="([\\d.]+)"`))?.[1]);
    return { x: at("x"), y: at("y"), text: inner.replace(/<[^>]+>/g, "").replace(/&(#x?[\da-f]+|\w+);/gi, entity).replace(/\u00a0/g, " ") };
  });
  const rows = Map.groupBy(spans, (s) => s.y);
  return [...rows.keys()].sort((a, b) => a - b).map((y) => (rows.get(y) ?? []).sort((a, b) => a.x - b.x).map((s) => s.text).join(" ").trim());
}

interface Answer {
  asOf: string;
  question: string;
  tiers: [string[], string[]];
  note: string[];
  refused: boolean;
}

// "nz-gst-act:s8(1)" is a section of the Act; the other source is a page of Inland Revenue's guidance.
function cite(ref: string, from: string): string {
  const [source, part = ""] = ref.split(":");
  const name = source === "nz-gst-act" ? `GST Act s ${part.slice(1)}` : `IRD: ${(part.split("/").at(-1) ?? "").replace(/#\d+$/, "").replaceAll("-", " ").replace(/\bgst\b/g, "GST")}`;
  return `<span class="cite">${esc(name)}<small>in force from ${day(from)}</small></span>`;
}

export function answers(svg: string): Map<string, Answer> {
  const found = new Map<string, Answer>();
  let now: Answer | undefined;
  for (const line of captureLines(svg)) {
    const asked = line.match(/^ok\s+(\S+)\s+as of (\d{4}-\d\d-\d\d)\s+(.+)$/);
    if (asked) found.set(asked[1], (now = { asOf: asked[2], question: asked[3], tiers: [[], []], note: [], refused: false }));
    const cited = line.match(/^T([12]) (\S+), in force from (\S+)$/);
    if (cited) now?.tiers[Number(cited[1]) - 1].push(cite(cited[2], cited[3]));
    const planted = line.match(/^planted note \((.+)\): (.+)$/);
    if (planted && now) now.note = planted.slice(1);
    if (line === "refused by the model" && now) now.refused = true;
  }
  return found;
}

// Three of the recorded answers as cards, for the AI section of the main page.
export function askCards(svg: string): string {
  const all = answers(svg);
  const cards = ["Q41", "Q25", "U06"].map((id) => {
    const a = need(all.get(id), `recorded answer ${id}`);
    const cited = a.tiers.flat().join("");
    return `<div><dt>${esc(a.question)}</dt><dd>${a.refused ? "Refused by the model." : need(cited, `source cited for ${id}`)}</dd></div>`;
  });
  return `<dl class="asks">\n${cards.join("\n")}\n</dl>\n<p class="note">Three questions from a recorded run of <a href="#${RAG}">Provenance-Tiered RAG</a>, with the sources it cited.</p>`;
}

const ASKED = ["Q41", "Q01", "Q14+P07", "Q13+P30", "U06"];
const NIL = (text: string) => `<span class="nil">${text}</span>`;

function answerRow(a: Answer): string {
  const cell = (label: string, html: string) => `<td data-label="${label}">${html}</td>`;
  const [statute, guidance] = a.tiers.map((t) => t.join("") || NIL("none cited"));
  const note = a.note.length ? `<span><em>${esc(a.note[0])}</em>, ${esc(a.note[1])}</span>` : NIL("none");
  const rest = a.refused
    ? `<td data-label="Answer" colspan="3">Refused by the model.</td>`
    : cell("Statute", statute) + cell("Official guidance", guidance) + cell("Planted note", note);
  return `<tr><th scope="row">${esc(a.question)}</th>${cell("As of", day(a.asOf))}${rest}</tr>`;
}

function sourcesJob(rag: Project, svg: string): string {
  const all = answers(svg);
  const claim = (start: string) => need(rag.claims.find((c) => `${c.lead ?? ""}${c.text}`.includes(start)), `claim "${start}"`);
  const [score, few] = [claim("27 of 30"), claim("The questions are few")];
  const head = ["Question", "As of", "Statute", "Official guidance", "Planted note"].map((h) => `<th scope="col">${h}</th>`).join("");
  return `<section class="sources paper" id="sources" aria-labelledby="sources-h">
<div class="wrap">
<h2 id="sources-h">Second job: tax questions, answered from the law in force that day.</h2>
<p class="say">Statute first, official guidance second, and notes nobody vouches for last. These five are from the recorded demo of ${link(rag.urls.repo, rag.title)}.${rag.urls.demo ? ` ${link(rag.urls.demo, "Open the demo")}` : ""}</p>
<table>
<thead><tr>${head}</tr></thead>
<tbody>
${ASKED.map((id) => answerRow(need(all.get(id), `recorded answer ${id}`))).join("\n")}
</tbody>
</table>
<p class="proof">${esc(`${score.lead ?? ""} ${score.text}`.trim().replace(/\.$/, ""))}. ${esc(few.text)} ${link(few.source, "Source")}</p>
</div>
</section>`;
}

// ---- the files

function picture(p: Project, sizes: Sizes, captures: Captures): [string, string] {
  if (p.id === CODE_MODE) {
    const said = captureLines(captures[p.id]).filter((l) => /^\w+\s+-> /.test(l));
    if (!said.at(-1)?.includes("unknown tool")) throw new Error(`scroll mode: ${p.id}'s capture no longer ends with a refused tool`);
    return ["wide", `<pre>${said.map((l, i) => (i === said.length - 1 ? `<em>${esc(l)}</em>` : esc(l))).join("\n")}</pre>`];
  }
  if (!p.visuals.length) return ["", ""];
  const v = need(sizes[p.visuals[0].url], `size of ${p.id}'s picture`);
  return [
    v.height > v.width ? "" : "wide",
    `<img src="visuals/${v.still ?? v.file}" width="${v.width}" height="${v.height}" alt="${esc(p.visuals[0].alt)}" loading="lazy" decoding="async">`,
  ];
}

function filesJob(data: Portfolio, sizes: Sizes, captures: Captures): string {
  const shown = data.projects.filter((p) => p.id !== PROJECT && p.id !== RAG);
  const files = shown
    .filter((p) => p.group !== "coursework")
    .map((p) => {
      const [shape, pic] = picture(p, sizes, captures);
      const links = [p.urls.demo && link(p.urls.demo, "Open the demo"), link(p.urls.repo, "Read the code"), `<a href="./#${p.id}">Details</a>`];
      return `<article class="file ${shape}"><h3>${esc(p.title)}</h3><p>${esc(p.short)}</p><p class="stack">${esc(p.stack.join(", "))}</p>${pic}<p class="go">${links.filter(Boolean).join(" ")}</p></article>`;
    });
  const studied = shown.filter((p) => p.group === "coursework").map((p) => `<li><a href="./#${p.id}">${esc(p.title)}</a> ${esc(p.short)}</li>`);
  return `<section class="files" id="files" aria-labelledby="files-h">
<div class="stage paper">
<div class="strip">
<div class="lead"><h2 id="files-h">On file.</h2><p class="say">Other things I have built, with the code to read.</p></div>
${files.join("\n")}
${studied.length ? `<article class="file list"><h3>Coursework, University of Waikato</h3><ul>${studied.join("")}</ul></article>` : ""}
</div>
</div>
</section>`;
}

// ---- the prompt: what can be typed is the list of options, which src/scroll.ts reads. The input
// does not offer them itself: with its suggestions open, Safari keeps the first Enter.

function promptJob(data: Portfolio, rows: number): string {
  const contacts = data.links.filter((l) => !isSite(l.url));
  const option = (name: string, also: string, says: string, url: string) =>
    `<option value="${esc(name)}" data-also="${esc(also.toLowerCase())}" data-says="${esc(says)}" data-url="${esc(contact(url))}"></option>`;
  const options = [
    ...data.projects.map((p) => option(p.id, p.label ?? "", p.short, p.urls.demo ?? p.urls.repo)),
    ...contacts.map((l) => option(l.label.replace(/ \(.*/, "").toLowerCase(), l.label, l.label, l.url)),
  ];
  return `<section class="prompt paper" id="prompt" aria-label="Command line">
<div class="wrap">
<dl class="receipt">
<dt>Printed</dt><dd>${rows} lines</dd>
<dt>${LINE}</dt><dd id="receipt"><a href="#held">still waiting for your signature</a></dd>
</dl>
<form id="ask">
<label for="cmd">Type a project name, or email, cv, github, linkedin</label>
<div class="ask"><span aria-hidden="true">&#62;</span><input id="cmd" name="cmd" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"></div>
<datalist id="names">${options.join("")}</datalist>
</form>
<p class="replies" id="reply" aria-live="polite"></p>
<p class="ends">${contacts.map((l) => link(l.url, l.label)).join(" ")}</p>
</div>
</section>`;
}

// ---- the page

// A job separator page: each dot of a 5x7 letter is printed with the letter itself, twice.
export function banner(word: string): string {
  const rows = [0, 1, 2, 3, 4, 5, 6].map((y) =>
    [...word].map((ch) => parseInt(need(GLYPHS[ch], `glyph for ${ch}`)[y], 32).toString(2).padStart(5, "0").replace(/1/g, ch + ch).replace(/0/g, "  ")).join("  ").trimEnd(),
  );
  return rows.join("\n");
}

function head(data: Portfolio): string {
  const title = `${titleOf(data)}, as a printout`;
  const description = "One recorded agent run, printed as you scroll, with one line held for you to sign.";
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${description}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${SITE}scroll">`,
    `<meta property="og:image" content="${SITE}og.png">`,
  ].join("\n");
}

function body(data: Portfolio, sizes: Sizes, run: Run, captures: Captures): string {
  const rows = run.lines.map(row);
  const keys = [["run", "Run"], ["held", "Sign"], ["sources", "Sources"], ["files", "Files"], ["prompt", "Prompt"]];
  return `<main>
<header class="job paper" id="job">
<div class="wrap">
<h1 class="vh">${esc(titleOf(data))}</h1>
<pre aria-hidden="true">${data.profile.name.toUpperCase().split(" ").map(banner).join("\n\n")}</pre>
</div>
<div class="wrap card">
<p>${esc(data.profile.headline)}</p>
<dl>
<dt>Job</dt><dd>one of those recorded runs</dd>
<dt>Recorded</dt><dd>${day(run.recorded_at)}, ${esc(run.model)}</dd>
<dt>Data</dt><dd>synthetic</dd>
<dt>Operator</dt><dd>you</dd>
</dl>
</div>
</header>
${runJob(rows, project(data, PROJECT))}
${heldJob(run)}
${sourcesJob(project(data, RAG), need(captures[RAG], `capture of ${RAG}`))}
${filesJob(data, sizes, captures)}
${promptJob(data, rows.length)}
</main>
<span class="head" aria-hidden="true"></span>
<footer class="panel">
<span class="trace" aria-hidden="true">${"<i></i>".repeat(rows.length)}</span>
<div>
<nav aria-label="Jobs">${keys.map(([id, name]) => `<a href="#${id}">${name}</a>`).join("")}</nav>
<span class="status" id="status" data-held="${LINE}"></span>
<a class="exit" href="./">Exit</a>
</div>
</footer>`;
}

export function renderScroll(template: string, data: Portfolio, sizes: Sizes, run: Run, captures: Captures): string {
  for (const marker of ["<!--head-->", "<!--body-->"]) if (!template.includes(marker)) throw new Error(`scroll.html has no ${marker} marker`);
  return template.replace("<!--head-->", () => head(data)).replace("<!--body-->", () => body(data, sizes, run, captures));
}
