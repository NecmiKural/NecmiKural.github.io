# NecmiKural.github.io

Source of https://necmikural.github.io: one static HTML page that works with JavaScript off, mirrored to the Hugging Face Space `necmikural/portfolio`. The page is arranged by skill: Backend, Mobile, Web, AI, Machine learning and Infrastructure, each with a few sentences on the work behind it and the projects that show it, then "Try it", a table of every working thing a visitor can open (Spaces, a dataset, a notebook, a live app), and "About". Every part has two colours, a ground and an ink, and the dark scheme swaps them. On wide screens the list of skills stays on the left and the page takes the colours of the part being read; on narrow ones the list is the first screen and each part is a block of its own. One line in the header opens a list of every project. "Open in 3D" shows the same projects in a 3D scene and "Open in scroll mode" is a page of its own; nothing opens by itself, and the page is complete without them.

`scripts/skills.ts` holds what the arrangement needs: the skills, their colours and sentences, which projects each one shows, and the "About" facts, which are the ones in the CV. The build stops unless every project in the content file is under exactly one skill, so a new project needs a line there.

## Where the words come from

`content/portfolio.json` and the CV in `public/cv/` are copies of files in [NecmiKural/NecmiKural](https://github.com/NecmiKural/NecmiKural). There, `content/portfolio.toml` is the source, and its CI checks weekly that every quoted number is still word for word in the project's README at the linked tag or commit.

Do not edit the copies. Change the TOML in that repo, run its build, push, then run `npm run sync-content` here and commit. CI compares the copies byte for byte with that repo's `main` on every push and every Monday, and fails if they differ.

The words about work and skills are this site's own (`scripts/skills.ts`), and so is one picture: Nunchi's, a scripted demo conversation (`public/assets/nunchi.png`, listed in `SHOTS`).

Project visuals (the flagship demos, app screenshots, crossfade's demo GIF, charts and figures from the other repos; a project may have several, and portrait screenshots sit side by side) are real outputs, fetched at build time from their repos at a pinned commit and served from this site, each with its size, alt text and caption. A GIF is served as a still of its first frame, cut at build time; with JavaScript it plays on its own, unless the visitor asks for less motion, and a button stops it and plays it again. Without JavaScript the still stays. On the page a visual rises into place as it scrolls into view, and in the 3D panel as the panel opens; neither moves with reduced motion or in print.

A flagship shows its one-line pitch, a picture and its main results; the full description and the other results fold away under them (`<details>`, so it opens without JavaScript, and prints open where the browser supports `::details-content`). `LEADS` in `scripts/render.ts` names the results that stay in view, and the build stops if one of them is reworded.

The Bank Reconciliation Agent's picture is a scene (`scripts/replay.ts`): one line of the recorded run its CI replays, fetched at build time from `docs/replay/A-slice.json` at the tag. The words around the recording are fixed, so the build stops if the recording no longer says what they say. The scene is HTML and CSS only: scroll-driven animations hold it still in the window and light its steps one by one. Without them, with reduced motion, in print, in a small window and in the 3D panel it is the finished picture.

The "Latest" strip in "About" is fetched at build time, not stored: the newest release and the newest commit to a default branch across the shown repos that are Necmi's own, under NecmiKural or the nunchi-app org (GitHub API, with the Actions token in CI), and the newest update to a Space or dataset in "Try it" (Hugging Face API), each with its date. A commit to the released repo on the release's own day is left out, since it says nothing new. If any request fails, the build leaves the strip out and logs why; it never shows a guess.

The strip follows the repos without a token in each of them: every hour a small `poll` job (`scripts/poll-latest.ts`, no `npm ci`) fetches a fresh strip and compares it with the live page, and only when they differ do the check, deploy and Space jobs run. So a release or a push to a shown repo reaches the page within about an hour plus one build. GitHub turns off scheduled workflows in a public repo after 60 days with no commits; it sends an email first, and one push turns them back on.

For search engines and AI agents, the build also writes, from the same content file: the heading as text (name and role); JSON-LD with a `ProfilePage` about the `Person` (university, country, topics, profiles) and the selected projects as `SoftwareSourceCode`; `robots.txt`, which lets every crawler in, AI crawlers named; `sitemap.xml`; and [`llms.txt`](https://llmstxt.org/), the page as Markdown. No hidden text: everything a crawler reads is on the page.

For agents in the browser, the page registers three read-only [WebMCP](https://webmachinelearning.github.io/webmcp/) tools where the browser offers `document.modelContext` (or the older `navigator.modelContext`): `portfolio.getProfile`, `portfolio.listProjects` (optionally one group) and `portfolio.getProject` (by id: the summary, each claim with its source link, the links and the Try it items). They answer from the same content file as the page (`scripts/webmcp.ts`), and accept only ids and groups that exist. WebMCP is experimental: Chrome offers it behind a flag, and on this site through an origin trial whose token is in `index.html` (Chrome 149 to 162; the token expires on 30 March 2027, and a test fails once it has, so renew it at https://developer.chrome.com/origintrials). The code is a separate chunk (`src/webmcp.ts`, 16 KB gzip budget) that `main.ts` imports only when the API exists, so other browsers download nothing for it.

`public/google1121c70e2b718f7d.html` verifies the site in Google Search Console: keep it, or the site loses its verification (a test checks it is served). Lighthouse audits only the page, not that file (`url` in `lighthouserc.json`).

## Commands

Node 24 (`.nvmrc`).

```bash
npm ci
npm run dev            # local server
npm run build          # dist/, fetches the visuals
npm run check          # types and the copy check over the repo and dist/
npm run size           # budgets: index.html under 20 KB gzip, entry JS under 2 KB, scroll.html under 16 KB and its JS under 3 KB, 3D mode under 200 KB per scene, each visual under 512 KB and all under 3 MB, og.png 1200x630
npm test               # Playwright: the page and scroll mode in Chromium, Firefox and WebKit; 3D mode in Chromium
npx lhci autorun       # Lighthouse, mobile
npm run og             # redraw public/og.png after the name or a skill changes
npm run sync-content   # copy the content file and the CV from the profile repo
```

The copy check looks for em and en dashes, generic banned phrases, email and phone patterns, and private terms. Private terms come from the `PRIVATE_TERMS` secret or a gitignored `.private-terms` file, one per line, and are reported by number only.

## 3D mode

`src/main.ts` is the only script the page loads (under 2 KB gzip). On "Open in 3D" it checks for WebGL 2 and loads the engine in `src/engine/` (three.js, the dialogs, sound, rendering on demand), which builds the scene from the page's own articles; the panel shows a copy of the article. Each scene is a chunk of its own in `src/scenes/`: the Lab (the default, a pixel-art lab at night drawn on a 2D canvas, with a slow ambient animation that stops in a hidden tab, with low power and with reduced motion), the Replay Deck, the Switchboard, the Glovebox and the Signal Box, chosen in the toolbar. Everything is procedural: no model files, image textures or fonts of its own.

3D mode keeps the content file's own groups and order, which each article carries in its `data-` attributes. Its panel takes the colours of the project's skill.

The lists of skills and projects are plain links (`scripts/render.ts`), so they work with JavaScript off. With it, `src/main.ts` marks the skill being read with `aria-current` and sets `data-on` on the page, which chooses the colours. The page's typeface is Schibsted Grotesk (SIL Open Font License, `public/assets/schibsted-grotesk-OFL.txt`), served from this site, with Arial stretched to its width until it arrives.

Design notes, colours, sound motifs and the "who is this?" test log are in [docs/concept.md](docs/concept.md).

## Scroll mode

`scroll.html` is a second page, reached by the "Open in scroll mode" link: the recorded run of the Bank Reconciliation Agent as a printout that prints as you scroll, one held line for the visitor to sign, the RAG project's recorded answers, every other project, and a prompt that takes a project's name. `scripts/scroll.ts` builds it from the content file, the same recording as the scene on the main page, and the text inside two of the project pictures; the build stops if one of them no longer says what the page says. `src/scroll.ts` is its only script (under 3 KB gzip), and without it the page is the finished printout. On GitHub Pages it is also at `/scroll`.

## CI (`.github/workflows/site.yml`)

On every push, pull request and weekly:
- the content copies match the profile repo;
- the copy check and the size budgets pass;
- Playwright: with JavaScript off, every project, claim and profile link is on the page and each skill's link reaches its section, which holds its projects; the heading is the name and role in text; for crawlers, the raw HTML (no script run) has the name, the role and every project, its JSON-LD parses and names the person and the selected projects, and `robots.txt`, `sitemap.xml` and `llms.txt` are served, with every project, demo and profile linked from `llms.txt`; "Try it" lists every item with its project; each flagship leads with its pitch, picture and main results, and the rest opens with a click; the RECON scene holds still and plays its steps in order, and is the finished picture with reduced motion, on paper and in a short window; with a stand-in `document.modelContext` the three WebMCP tools are registered and answer from the content, and without one nothing is fetched for them; the "Latest" strip, when present, has real dates and links; at 320, 768, 1024 and 1440 px in light and dark, nothing overflows, the intro is above the fold and axe finds no WCAG 2.2 AA violations;
- Playwright, 3D mode (Chromium, WebGL in software): nothing opens or loads on its own; on a phone the button is large and works; for every scene: every project opens from the rail by keyboard and Escape steps back out; the focus order; no model or font requests, and no images beyond the page's own; no frames while idle (the Lab: a slow ambient animation that rests in a hidden tab and with low power, and none with reduced motion); reduced motion; sound off by default; no WebGL 2 and a lost context; axe with the deck and a project open;
- Playwright, the skills: with JavaScript off the list of all projects opens and links to every one; on a wide screen the skills sit beside the content, the one reached is marked and the page takes its colours; on a phone they are the first screen;
- Playwright, scroll mode: with JavaScript off and with reduced motion the whole printout is there; the rows print as the page scrolls and the totals match them; each of the three signing keys; the prompt; the keyboard; print; no overflow from 320 px up, no request to another site; axe;
- Lighthouse mobile: Performance 95 or more, Accessibility, Best Practices and SEO 100;
- lychee finds no broken links. LinkedIn is skipped because it blocks bots. github.com is skipped because it answers a runner's burst of requests with 503; the profile repo's `check --online` verifies those links with a token.

On a push to `main`, on the weekly run, and on an hourly run whose poll found the "Latest" strip out of date, the `deploy` job publishes `dist/` to GitHub Pages, and the `space` job uploads the same files to the Space. That job skips its steps until `HF_TOKEN` exists in the `hugging-face` environment. To turn it on:
1. Create the static Space `necmikural/portfolio` on Hugging Face.
2. Create a fine-grained token with write access to that Space only.
3. Add it: `gh secret set HF_TOKEN --env hugging-face -R NecmiKural/NecmiKural.github.io`.

## Licence

The code is MIT (`LICENSE`). The portfolio text and images are not covered.
