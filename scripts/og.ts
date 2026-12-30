// Draws public/og.png (1200x630), the link preview image, from the page's own skills and colours.
// Run after the name or a skill changes: npm run og

import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { esc, type Portfolio } from "./render.ts";
import { SKILLS, SUMMARY } from "./skills.ts";

const data: Portfolio = JSON.parse(readFileSync("content/portfolio.json", "utf8"));
const font = readFileSync("public/assets/schibsted-grotesk.woff2").toString("base64");
const row = (s: (typeof SKILLS)[number]) => `<li style="background:${s.ground};color:${s.ink}">${esc(s.name)}</li>`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Schibsted; font-weight: 400 900; src: url(data:font/woff2;base64,${font}); }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; display: grid; grid-template-columns: 1fr 1fr; font-family: Schibsted; background: ${SKILLS[0].ink}; color: ${SKILLS[0].ground}; }
div { display: flex; flex-direction: column; justify-content: space-between; padding: 56px 48px 52px 60px; }
h1 { font-size: 104px; font-weight: 600; line-height: .98; letter-spacing: -.045em; }
p { font-size: 32px; line-height: 1.35; }
ul { padding: 0; list-style: none; }
li { height: 105px; padding: 0 36px; font-size: 62px; font-weight: 600; line-height: 100px; letter-spacing: -.045em; }
</style>
<div><h1>${esc(data.profile.name)}</h1><p>${esc(SUMMARY)}</p></div>
<ul>${SKILLS.map(row).join("")}</ul>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "public/og.png" });
await browser.close();
console.log(`og: public/og.png with ${SKILLS.length} skills`);
