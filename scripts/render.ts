// Renders the page from content/portfolio.json, a copy of the profile repo's generated file.
// Pure: no I/O. Used by vite.config.ts (the page) and scripts/og.ts (the share image).

import { ABOUT, INTRO, PARTS, SHOTS, SKILLS, SUMMARY, TRY, type Skill } from "./skills.ts";

export const SITE = "https://necmikural.github.io/";

const SEP = " · ";
const COURSEWORK = "Coursework, University of Waikato";
// The content file's groups: the 3D rail and llms.txt go by them, the page by skill (scripts/skills.ts).
// Same headings and note as the profile README (scripts/portfolio.py in NecmiKural/NecmiKural).
const HEADINGS: Record<string, string> = {
  flagship: "Selected work",
  software: "Software",
  coursework: "Machine learning coursework, University of Waikato",
  "open-source": "Open source",
};
const COURSEWORK_NOTE =
  "Individual work unless stated. Course data and trained weights are not published.";
// The claims a flagship shows at once, by how their text starts; the rest fold away under it. A
// claim that is reworded stops the build here, so a result never folds away unnoticed.
const LEADS: Record<string, string[]> = {
  "bank-reconciliation-agent": ["0 wrong matches in 460", "0 of 40 injected lines"],
  "provenance-tiered-rag": ["96 of 96 answers", "27 of 30", "The questions are few"],
};
const SOURCE_REPO = "https://github.com/NecmiKural/NecmiKural.github.io";
const CONTENT_SOURCE = "https://github.com/NecmiKural/NecmiKural/blob/main/content/portfolio.toml";
// For the structured data (head below): facts the content file states only in prose. The
// university and the country are checked against that prose, so the two cannot drift apart.
const ROLE = "software engineer";
const UNIVERSITY = "University of Waikato";
const KNOWS_ABOUT = [
  "C#", ".NET", "SQL Server", "PostgreSQL", "TypeScript", "React", "Flutter", "Python", "Machine learning",
  "AI agents", "Model Context Protocol (MCP)", "Retrieval-augmented generation (RAG)", "Docker",
];
// Named in robots.txt so the welcome is explicit; "*" already lets every crawler in.
const AI_CRAWLERS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended"];

export interface Link {
  label: string;
  url: string;
  icon?: string;
}
export interface Claim {
  lead?: string;
  text: string;
  source: string;
}
export interface Project {
  id: string;
  title: string;
  group: string;
  label?: string;
  ref?: string;
  short: string;
  pitch?: string;
  card: string;
  stack: string[];
  byline: string;
  visuals: { url: string; alt: string; caption: string | null }[];
  demo_note?: string;
  urls: {
    repo: string;
    release: string | null;
    results: string | null;
    visual: string | null;
    demo: string | null;
    extra: { label: string; url: string }[];
  };
  claims: Claim[];
}
// A working thing a visitor can open (a Space, a dataset, a notebook, a live app), for "Try it".
export interface TryItem {
  name: string;
  url: string;
  kind: string;
  project: string;
  see: string;
  note: string | null;
}
export interface Portfolio {
  profile: Record<
    "name" | "headline" | "education" | "location" | "availability" | "provenance",
    string
  >;
  links: Link[];
  projects: Project[];
  try: TryItem[];
}
// The newest release and commit across the shown repos and the newest update to a Space or dataset
// in "Try it", fetched at build time (scripts/latest.ts). Null when a fetch failed: the strip is
// left out.
export interface Latest {
  release: { repo: string; tag: string; url: string; date: string };
  commit: { repo: string; url: string; date: string };
  update: { name: string; kind: string; url: string; date: string };
}
// Each visual as served from public/visuals, by its URL: its file, its size, and for a moving
// image a still.
export type Sizes = Record<string, { width: number; height: number; file: string; still?: string }>;
// A project's own scene, as HTML, by project id (scripts/replay.ts). It takes the visual's place.
export type Scenes = Record<string, string>;

export const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function need<T>(value: T | null | undefined, where: string): T {
  if (value === undefined || value === null || value === "") throw new Error(`missing ${where}`);
  return value;
}

function https(url: string): string {
  if (!url.startsWith("https://")) throw new Error(`link is not https: ${url}`);
  return url;
}

const href = (url: string): string => esc(https(url));

// A profile link may also be an email address; every other link must be https.
export const contact = (url: string): string => (url.startsWith("mailto:") ? url : https(url));

const atRef = (ref: string): string => (ref.startsWith("v") ? ref : `commit ${ref.slice(0, 7)}`);

export const isSite = (url: string): boolean => url.replace(/\/$/, "") === SITE.replace(/\/$/, "");

// "source: README at v1.1.0", as in the profile README.
export function sourceLabel(url: string): string {
  const m = url.match(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/([^/]+)\/(.+)$/);
  if (!m) throw new Error(`claim source is not a GitHub blob link: ${url}`);
  return `source: ${m[2] === "README.md" ? "README" : m[2]} at ${atRef(m[1])}`;
}

// Width and height from the root viewBox, so the image reserves its space before it loads.
export function svgSize(svg: string, where: string): { width: number; height: number } {
  const root = svg.match(/<svg\b[^>]*>/)?.[0];
  if (!root) throw new Error(`${where}: not an SVG`);
  if (/<script\b|<[^>]+\son\w+\s*=/i.test(svg)) throw new Error(`${where}: SVG contains script`);
  const box = root.match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/);
  if (!box) throw new Error(`${where}: SVG has no viewBox`);
  return { width: Math.round(Number(box[1])), height: Math.round(Number(box[2])) };
}

// The kind and pixel size of a fetched visual, from its own bytes: PNG and GIF headers, or the
// viewBox of an SVG (which must hold no script).
export function imageSize(bytes: Uint8Array, where: string): { kind: "svg" | "png" | "gif"; width: number; height: number } {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  const sized = (kind: "svg" | "png" | "gif", width: number, height: number) => {
    if (!(width > 0 && height > 0)) throw new Error(`${where}: no size in the ${kind} header`);
    return { kind, width, height };
  };
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") {
    if (bytes.length < 24) throw new Error(`${where}: truncated PNG`);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return sized("png", view.getUint32(16), view.getUint32(20));
  }
  if (ascii(0, 4) === "GIF8") return sized("gif", bytes[6] | (bytes[7] << 8), bytes[8] | (bytes[9] << 8));
  const { width, height } = svgSize(new TextDecoder().decode(bytes), where);
  return sized("svg", width, height);
}

// The first frame of a GIF, as a GIF of its own: everything up to the end of the first image,
// then the trailer. Shown until the visitor plays the moving image.
export function firstFrame(gif: Uint8Array, where: string): Uint8Array {
  const table = (packed: number) => (packed & 0x80 ? 3 * 2 ** ((packed & 7) + 1) : 0);
  const blocks = (at: number) => {
    while (at < gif.length && gif[at] !== 0) at += gif[at] + 1; // data sub-blocks, up to the empty one
    if (at >= gif.length) throw new Error(`${where}: truncated GIF`);
    return at + 1;
  };
  let at = 13 + table(gif[10]);
  while (at < gif.length) {
    if (gif[at] === 0x21) at = blocks(at + 2); // an extension: label, then its sub-blocks
    else if (gif[at] === 0x2c) {
      at = blocks(at + 10 + table(gif[at + 9]) + 1); // descriptor, colour table, LZW size, data
      const still = new Uint8Array(at + 1);
      still.set(gif.subarray(0, at));
      still[at] = 0x3b;
      return still;
    } else break;
  }
  throw new Error(`${where}: no image in the GIF`);
}

function a(url: string, text: string, suffix = ""): string {
  return `<a href="${href(url)}">${esc(text)}${suffix}</a>`;
}

function linkRow(p: Project): string[] {
  const u = p.urls;
  const of = `<span class="vh"> for ${esc(p.title)}</span>`;
  const row: string[] = [];
  if (u.release) row.push(a(u.release, `Release ${need(p.ref, `${p.id}.ref`)}`, of));
  if (u.results) {
    const anchor = u.results.split("#")[1];
    const name = anchor ? anchor[0].toUpperCase() + anchor.slice(1).replaceAll("-", " ") : "Results";
    row.push(a(u.results, `${name} at ${atRef(need(p.ref, `${p.id}.ref`))}`, of));
  }
  for (const e of u.extra) row.push(a(e.url, e.label, of));
  if (u.demo) row.push(a(u.demo, "Demo", of) + (p.demo_note ? ` (${esc(p.demo_note)})` : ""));
  return row;
}

// The claims a project shows at once, and the ones that fold away.
export function splitClaims(p: Pick<Project, "id" | "claims">): [Claim[], Claim[]] {
  const leads = LEADS[p.id];
  if (!leads) return [p.claims, []];
  const shown = leads.map((start) => need(p.claims.find((c) => c.text.startsWith(start)), `projects[${p.id}] claim "${start}"`));
  return [shown, p.claims.filter((c) => !shown.includes(c))];
}

function claimList(claims: Claim[], where: string): string {
  const items = claims.map(
    (c) =>
      `<li>${c.lead ? `<strong>${esc(c.lead)}</strong> ` : ""}${esc(need(c.text, `${where}.claim`))}` +
      ` <a class="src" href="${href(c.source)}">${esc(sourceLabel(c.source))}</a></li>`,
  );
  return items.length ? `<ul class="claims">\n${items.join("\n")}\n</ul>` : "";
}

function figuresOf(p: Project, sizes: Sizes, where: string): string {
  // A moving image is served as its first frame, with data-play naming the moving one: src/main.ts
  // plays it and reveals the button that stops it. Without JavaScript the first frame stays.
  const visuals = p.visuals.map((pic) => {
    const v = need(sizes[pic.url], `${where} visual size`);
    const img =
      `<img class="visual" src="visuals/${v.still ?? v.file}"${v.still ? ` data-play="visuals/${v.file}"` : ""}` +
      ` alt="${esc(need(pic.alt, `${where}.visuals.alt`))}" width="${v.width}" height="${v.height}" loading="lazy" decoding="async">`;
    const play = v.still ? `<button class="play" type="button" hidden>Play the demo<span class="vh"> of ${esc(p.title)}</span></button>` : "";
    const caption = pic.caption ? `<figcaption>${esc(pic.caption)}</figcaption>` : "";
    // A portrait image (a phone screenshot) gets a narrow column, so two sit side by side (index.html).
    return `<figure class="figure${v.height > v.width ? " tall" : ""}">${img}${play}${caption}</figure>`;
  });
  const shot = SHOTS[p.id];
  if (shot) {
    visuals.push(
      `<figure class="figure tall"><img class="visual" src="assets/${shot.file}" alt="${esc(shot.alt)}" width="${shot.width}" height="${shot.height}"` +
        ` loading="lazy" decoding="async"><figcaption>${esc(shot.caption)}</figcaption></figure>`,
    );
  }
  return visuals.length ? `<div class="figures">${visuals.join("")}</div>` : "";
}

const cardOf = (p: Project, where: string): string => `<p>${esc(need(p.card, `${where}.card`))}</p>`;

// A flagship leads with its one-line pitch, a picture and its main results; the full description
// and the other results are one click away, with or without JavaScript.
function flagship(p: Project, sizes: Sizes, scene: string, where: string): string[] {
  const [shown, folded] = splitClaims(p);
  const figures = figuresOf(p, sizes, where);
  return [
    `<p>${esc(need(p.pitch, `${where}.pitch`))}</p>`,
    scene || figures,
    claimList(shown, where),
    `<details class="fold"><summary>Details${folded.length ? ` and ${folded.length} more findings` : ""}<span class="vh"> on ${esc(p.title)}</span></summary>`,
    cardOf(p, where),
    claimList(folded, where),
    scene && figures,
    "</details>",
  ];
}

// The data attributes are for 3D mode, which keeps the content file's order and groups.
function article(data: Portfolio, p: Project, sizes: Sizes, scene = ""): string {
  if (!/^[a-z0-9-]+$/.test(p.id)) throw new Error(`bad project id: ${p.id}`);
  const where = `projects[${p.id}]`;
  const byline = need(p.byline, `${where}.byline`).replace(COURSEWORK + SEP, "");
  const content = p.group === "flagship" ? flagship(p, sizes, scene, where) : [cardOf(p, where), claimList(p.claims, where), figuresOf(p, sizes, where)];
  const row = linkRow(p);
  return [
    `<article id="${p.id}" data-at="${data.projects.indexOf(p)}" data-group="${p.group}" data-heading="${esc(HEADINGS[p.group])}"${p.label ? ` data-label="${esc(p.label)}"` : ""}>`,
    `<h3>${a(need(p.urls.repo, `${where}.urls.repo`), need(p.title, `${where}.title`))}</h3>`,
    `<p class="byline">${esc([byline, p.stack.join(", ")].filter(Boolean).join(SEP))}</p>`,
    ...content,
    row.length ? `<p class="more">${row.join(SEP)}</p>` : "",
    "</article>",
  ]
    .filter(Boolean)
    .join("\n");
}

// The page title and the text of its heading.
export const titleOf = (data: Portfolio): string => `${need(data.profile.name, "profile.name")}, ${ROLE}`;

// Education, location and availability, joined into one line as in the profile README; an empty
// field is skipped.
export const factsOf = (prof: Portfolio["profile"]): string =>
  [need(prof.education, "profile.education"), prof.location, prof.availability].filter(Boolean).join(" ");

// schema.org JSON-LD: the page is a profile page about the person, who wrote the selected projects.
function structuredData(data: Portfolio): object {
  const { name, education, location } = data.profile;
  if (!education.includes(UNIVERSITY)) throw new Error(`profile.education does not name ${UNIVERSITY}`);
  if (!/Aotearoa|New Zealand/.test(location)) throw new Error("profile.location is not in New Zealand");
  const person = {
    "@type": "Person",
    "@id": `${SITE}#person`,
    name,
    url: SITE,
    jobTitle: ROLE[0].toUpperCase() + ROLE.slice(1),
    description: SUMMARY,
    alumniOf: { "@type": "CollegeOrUniversity", name: UNIVERSITY },
    address: { "@type": "PostalAddress", addressCountry: "NZ" },
    knowsAbout: KNOWS_ABOUT,
    // Profiles elsewhere; the site itself and the CV it serves are not.
    sameAs: data.links.filter((l) => l.url.startsWith("https://") && new URL(l.url).origin !== new URL(SITE).origin).map((l) => l.url),
  };
  const code = data.projects
    .filter((p) => p.group === "flagship")
    .map((p) => ({
      "@type": "SoftwareSourceCode",
      "@id": `${SITE}#${p.id}`,
      name: p.title,
      description: p.card,
      codeRepository: p.urls.repo,
      keywords: p.stack,
      author: { "@id": person["@id"] },
    }));
  const page = { "@type": "ProfilePage", "@id": SITE, url: SITE, name: titleOf(data), mainEntity: { "@id": person["@id"] } };
  return { "@context": "https://schema.org", "@graph": [page, person, ...code] };
}

// Each part's two colours: for the page while the part is being read (data-on, src/main.ts), and
// for the part itself, which on narrow screens is a block of its own.
function colours(): string {
  const rules = (dark: boolean) =>
    PARTS.map(({ id, ground, ink }) => `[data-on=${id}],:where(#${id}){--ground:${dark ? ink : ground};--ink:${dark ? ground : ink}}`).join("");
  return `${rules(false)}@media (prefers-color-scheme:dark){${rules(true)}}`;
}

function head(data: Portfolio): string {
  const { name } = data.profile;
  const title = titleOf(data);
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(SUMMARY)}">`,
    `<link rel="canonical" href="${SITE}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${SITE}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(SUMMARY)}">`,
    `<meta property="og:image" content="${SITE}og.png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(`${name}. ${SUMMARY}`)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<style>${colours()}</style>`,
    `<script type="application/ld+json">${JSON.stringify(structuredData(data)).replace(/</g, "\\u003c")}</script>`,
  ].join("\n");
}

const DAY = new Intl.DateTimeFormat("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function when(iso: string): string {
  if (Number.isNaN(Date.parse(iso))) throw new Error(`not a date: ${iso}`);
  return `<time datetime="${esc(iso)}">${DAY.format(new Date(iso))}</time>`;
}

export function latestStrip(latest: Latest | null): string {
  if (!latest) return "";
  const { release: r, commit: c, update: u } = latest;
  // A commit to the released repo on the release's own day is the release, near enough.
  const sameDay = c.repo === r.repo && DAY.format(new Date(c.date)) === DAY.format(new Date(r.date));
  return (
    `<p class="latest"><span class="label">Latest</span>` +
    ` <span>Release <a href="${href(r.url)}">${esc(r.tag)}</a> of ${esc(r.repo)}, ${when(r.date)}</span>` +
    (sameDay ? "" : ` <span>Commit to <a href="${href(c.url)}">${esc(c.repo)}</a>, ${when(c.date)}</span>`) +
    ` <span>${esc(u.kind)} <a href="${href(u.url)}">${esc(u.name)}</a> updated ${when(u.date)}</span></p>`
  );
}

const opening = (part: { id: string; name: string; lead: string }): string[] => [
  `<section id="${part.id}" aria-labelledby="${part.id}-h">`,
  `<h2 id="${part.id}-h">${esc(part.name)}</h2>`,
  `<p class="lead">${esc(part.lead)}</p>`,
];

const list = (rows: string[][]): string => `<ul class="rows">\n${rows.map(([name, about]) => `<li>${name} <span>${about}</span></li>`).join("\n")}\n</ul>`;

// "Try it": one row per working thing, with the project it belongs to. On phones the rows stack
// (index.html), so the table elements carry their roles explicitly to keep their meaning.
function tryIt(data: Portfolio): string {
  if (!data.try.length) return "";
  const rows = data.try.map((t) => {
    const p = need(data.projects.find((x) => x.id === t.project), `try ${t.name}: project ${t.project}`);
    return (
      `<tr role="row"><th role="rowheader" scope="row"><a href="${href(t.url)}">${esc(need(t.name, "try.name"))}</a>` +
      ` <a class="of" href="#${p.id}">${esc(p.title)}</a></th>` +
      `<td role="cell" data-label="Type">${esc(need(t.kind, "try.kind"))}</td>` +
      `<td role="cell" data-label="What you'll see">${esc(need(t.see, "try.see"))}</td>` +
      `<td role="cell" data-label="Note" class="note">${esc(t.note ?? "")}</td></tr>`
    );
  });
  const cols = ["Name", "Type", "What you'll see", "Note"].map((c) => `<th role="columnheader" scope="col">${esc(c)}</th>`);
  return [
    ...opening(TRY),
    `<table class="try" role="table" aria-labelledby="try-h">`,
    `<thead><tr role="row">${cols.join("")}</tr></thead>`,
    `<tbody>\n${rows.join("\n")}\n</tbody></table>`,
    `<p class="note">This page has two other forms. <a href="scroll.html">Scroll mode</a> is a recorded agent run, printed as you scroll, where one line needs your signature. Open in 3D shows the same projects in a 3D scene.</p>`,
    `</section>`,
  ].join("\n");
}

// Every project is shown under exactly one skill, or the build stops.
export function checkSkills(data: Portfolio, skills: Pick<Skill, "projects">[] = SKILLS): void {
  const placed = skills.flatMap((s) => s.projects);
  const wrong = [
    ...data.projects.filter((p) => placed.filter((id) => id === p.id).length !== 1).map((p) => p.id),
    ...placed.filter((id) => !data.projects.some((p) => p.id === id)),
  ];
  if (wrong.length) throw new Error(`scripts/skills.ts: not under exactly one skill, or not a project: ${wrong.join(", ")}`);
  const unknown = data.projects.find((p) => !(p.group in HEADINGS));
  if (unknown) throw new Error(`unknown group ${unknown.group} for ${unknown.id}`);
}

// A skill: what the work was, the tools, a list of its projects where there are several, and each
// project in full. `scenes` may hold a scene of the skill's own, by its id.
function skillSection(s: Skill, data: Portfolio, sizes: Sizes, scenes: Scenes): string {
  const projects = s.projects.map((id) => need(data.projects.find((p) => p.id === id), `project ${id}`));
  return [
    ...opening(s),
    scenes[s.id] ?? "",
    ...s.text.map((t) => `<p>${esc(t)}</p>`),
    `<p class="tools">${esc(s.tools)}</p>`,
    projects.length > 1 ? list(projects.map((p) => [`<a href="#${p.id}">${esc(p.title)}</a>`, esc(p.short)])) : "",
    projects.every((p) => p.group === "coursework") ? `<p class="note">${COURSEWORK_NOTE}</p>` : "",
    ...projects.map((p) => article(data, p, sizes, scenes[p.id])),
    `</section>`,
  ]
    .filter(Boolean)
    .join("\n");
}

function about(data: Portfolio, links: string, latest: Latest | null): string {
  const rows = (pairs: string[][]) => list(pairs.map(([what, where]) => [`<b>${esc(what)}</b>`, esc(where)]));
  const email = data.links.find((l) => l.url.startsWith("mailto:"));
  return [
    ...opening(ABOUT),
    rows(ABOUT.work),
    rows(ABOUT.study),
    email ? `<p class="mail"><a href="${esc(contact(email.url))}">Write to me</a></p>` : "",
    links,
    latestStrip(latest),
    `<p class="note">Numbers in the projects are quoted word for word from each project's README at the linked tag or commit; CI checks weekly that they are still there.` +
      ` Built from <a href="${CONTENT_SOURCE}">the profile README's content file</a>. <a href="${SOURCE_REPO}">Source of this site</a>.</p>`,
    `</section>`,
  ]
    .filter(Boolean)
    .join("\n");
}

function body(data: Portfolio, sizes: Sizes, latest: Latest | null, scenes: Scenes): string {
  checkSkills(data);
  const name = need(data.profile.name, "profile.name");
  const links = `<ul class="links">\n${data.links
    .filter((l) => !isSite(l.url))
    .map((l) => `<li><a href="${esc(contact(l.url))}">${esc(l.label)}</a></li>`)
    .join("\n")}\n</ul>`;
  const parts = PARTS.filter((p) => p !== TRY || data.try.length);
  const all = SKILLS.flatMap((s) => s.projects).map((id) => need(data.projects.find((p) => p.id === id), `project ${id}`));
  return [
    "<header>",
    `<div class="who"><h1>${esc(name)}, ${ROLE}</h1>`,
    `<p>${esc(INTRO)}</p></div>`,
    `<nav aria-label="Skills">\n${parts.map((p) => `<a href="#${p.id}">${esc(p.name)}</a>`).join("\n")}\n</nav>`,
    `<details class="all"><summary>All ${all.length} projects</summary>\n<ul>\n${all.map((p) => `<li><a href="#${p.id}">${esc(p.title)}</a></li>`).join("\n")}\n</ul></details>`,
    links,
    // In place from the first paint, so showing it shifts nothing; a noscript style in index.html
    // hides the button when JavaScript is off.
    `<p class="modes"><button id="power" class="mode" type="button">Open in 3D</button>` +
      ` <a class="mode" href="scroll.html">Open in scroll mode</a></p>`,
    `<p id="power-status" class="note" role="status"></p>`,
    "</header>",
    `<main>\n${[...SKILLS.map((s) => skillSection(s, data, sizes, scenes)), tryIt(data), about(data, links, latest)].filter(Boolean).join("\n")}\n</main>`,
  ].join("\n");
}

export function renderPage(template: string, data: Portfolio, sizes: Sizes, latest: Latest | null = null, scenes: Scenes = {}): string {
  for (const marker of ["<!--head-->", "<!--body-->"]) {
    if (!template.includes(marker)) throw new Error(`index.html has no ${marker} marker`);
  }
  return template.replace("<!--head-->", () => head(data)).replace("<!--body-->", () => body(data, sizes, latest, scenes));
}

// llms.txt (llmstxt.org): the page as Markdown for language models, from the same content.
function llms(data: Portfolio): string {
  const item = (text: string, url: string, note?: string | null) => `- [${text}](${contact(url)})${note ? `: ${note}` : ""}`;
  const linkedin = need(data.links.find((l) => l.label === "LinkedIn"), "a LinkedIn link");
  const projects = (groups: string[]) =>
    data.projects.filter((p) => groups.includes(p.group)).map((p) => item(p.title, p.urls.repo, `${p.card} (${p.byline})`));
  return [
    `# ${titleOf(data)}`,
    "",
    `> ${SUMMARY}`,
    "",
    factsOf(data.profile),
    "",
    `To get in touch, use [LinkedIn](${https(linkedin.url)}). The page ${SITE} has every project below, with figures quoted from each project's README and a link to their source.`,
    "",
    "## Skills",
    "",
    ...SKILLS.map((s) => `- ${s.name}: ${s.tools}`),
    "",
    `## ${HEADINGS.flagship}`,
    "",
    ...projects(["flagship"]),
    "",
    "## Try it",
    "",
    ...data.try.map((t) => item(t.name, t.url, `${t.kind}. ${t.see}`)),
    "",
    "## Links",
    "",
    ...data.links.filter((l) => !isSite(l.url)).map((l) => item(l.label, l.url)),
    "",
    "## Optional",
    "",
    ...projects(Object.keys(HEADINGS).filter((g) => g !== "flagship")),
    "",
  ].join("\n");
}

// Files served beside the page for crawlers: robots.txt lets every one in, the sitemap lists the
// page and the files it links to on this site (the CV), and llms.txt is above.
export function crawlerFiles(data: Portfolio): Record<string, string> {
  const served = [SITE, ...data.links.filter((l) => l.url.startsWith(SITE)).map((l) => l.url)];
  return {
    "robots.txt": [...["*", ...AI_CRAWLERS].map((a) => `User-agent: ${a}`), "Allow: /", "", `Sitemap: ${SITE}sitemap.xml`, ""].join("\n"),
    "sitemap.xml": [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
      ...served.map((u) => `<url><loc>${href(u)}</loc></url>`),
      `</urlset>`,
      "",
    ].join("\n"),
    "llms.txt": llms(data),
  };
}
