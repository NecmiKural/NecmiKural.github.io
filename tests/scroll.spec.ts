// Scroll mode (scroll.html), built from the real recording. Its words are checked at build time
// (scripts/scroll.ts); these tests check what the visitor can see, press and reach.

import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contact, isSite, type Portfolio } from "../scripts/render.ts";

const data: Portfolio = JSON.parse(readFileSync("content/portfolio.json", "utf8"));
const contacts = data.links.filter((l) => !isSite(l.url));
const LINES = 40;
const DESKTOP = { width: 1440, height: 900 };

const goTo = async (page: Page, y: number) => {
  await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
};
const readThrough = async (page: Page) => {
  const { length, step } = await page.evaluate(() => ({ length: document.documentElement.scrollHeight, step: innerHeight / 2 }));
  for (let y = 0; y <= length; y += step) await goTo(page, y);
};
// How many rows there are of each kind, and what the totals under them say.
const counted = (page: Page) =>
  page.evaluate(() => {
    const count = (css: string) => String(document.querySelectorAll(css).length);
    const rows = { policy: count('.row[data-kind="policy"]'), held: count('.row[data-kind="held"]'), escalated: count('.row[data-kind="escalated"]'), order: count(".row[data-order]") };
    const said = Object.fromEntries([...document.querySelectorAll<HTMLElement>("[data-total]")].map((b) => [b.dataset.total, b.textContent]));
    return { rows, said };
  });
const totalsMatch = async (page: Page) => {
  const { rows, said } = await counted(page);
  expect(said).toEqual(rows);
};
const allPrinted = async (page: Page) => {
  await expect(page.locator(".row")).toHaveCount(LINES);
  const clipped = await page.locator(".row .ink").evaluateAll((all) => all.filter((e) => getComputedStyle(e).clipPath !== "none" || !e.getClientRects().length).length);
  expect(clipped).toBe(0);
};
const noViolations = async (page: Page) => {
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
};
const toSigning = async (page: Page) => {
  await page.getByRole("navigation", { name: "Jobs" }).getByRole("link", { name: "Sign" }).click();
  await expect(page.locator(".keys button").first()).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".sign")).toHaveCSS("opacity", "1");
};

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the main page leads to the finished printout, and Exit leads back", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Open in scroll mode" }).click();
    await expect(page).toHaveURL(/\/scroll\.html$/);
    await allPrinted(page);
    await totalsMatch(page);
    for (const l of contacts) await expect(page.locator(`.ends a[href="${contact(l.url)}"]`)).toBeVisible();
    await expect(page.locator(".keys, #ask")).toHaveCount(2);
    for (const useless of [".keys", "#ask"]) await expect(page.locator(useless)).toBeHidden();
    await page.getByRole("link", { name: "Exit" }).click();
    await expect(page.locator("#power-row")).toBeAttached();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const viewport of [{ width: 390, height: 844 }, DESKTOP]) {
    test(`${viewport.width}px: everything is printed, nothing holds the page, and axe finds no violations`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/scroll.html");
      await expect(page.locator("#status")).not.toBeEmpty();
      await expect(page.locator("html.live, .pin")).toHaveCount(0);
      await allPrinted(page);
      await totalsMatch(page);
      await noViolations(page);
    });
  }
});

test.describe("on a wide screen", () => {
  test.use({ viewport: DESKTOP });

  test("the lines print as the page scrolls, and the totals count them", async ({ page }) => {
    await page.goto("/scroll.html");
    await expect(page.locator("#status")).toHaveText("Ready");
    await expect(page.locator(".row.on")).toHaveCount(0);
    await expect(page.locator("#held.pin, #files.pin")).toHaveCount(2);
    await goTo(page, await page.locator(".row").nth(20).evaluate((e) => e.getBoundingClientRect().top - innerHeight / 2));
    await expect(page.locator("#status")).toHaveText(new RegExp(`^Printing line \\d+ of ${LINES}$`));
    await readThrough(page);
    await expect(page.locator(".row.on")).toHaveCount(LINES);
    const kinds = await page.locator(".row").evaluateAll((rows) => rows.map((r) => (r as HTMLElement).dataset.kind));
    expect(await page.locator(".trace i").evaluateAll((marks) => marks.map((m) => m.classList[0]))).toEqual(kinds);
    await totalsMatch(page);
  });

  test("each signing key stamps the line and says what it did", async ({ page }) => {
    await page.goto("/scroll.html");
    await toSigning(page);
    await expect(page.locator("#status")).toContainText("needs your signature");
    await noViolations(page);
    const keys = page.locator(".keys button");
    await expect(keys).toHaveCount(3);
    for (const key of await keys.all()) {
      await key.click();
      await expect(page.locator('.keys [aria-pressed="true"]')).toHaveText((await key.textContent()) as string);
      for (const part of ["stamp", "verdict", "receipt"]) await expect(page.locator(`#${part}`)).toHaveText((await key.getAttribute(`data-${part}`)) as string);
    }
    await expect(page.locator("#status")).toHaveText("All lines printed");
  });

  test("the keys cannot be pressed before they are in view", async ({ page }) => {
    await page.goto("/scroll.html");
    await goTo(page, await page.locator("#held").evaluate((e) => e.getBoundingClientRect().top + scrollY));
    await expect(page.locator("#held .stage")).toHaveCSS("pointer-events", "none");
  });

  test("a link to a part of the page opens at that part", async ({ page }) => {
    await page.goto("/scroll.html#held");
    await expect(page.locator(".sign")).toHaveCSS("opacity", "1");
    await expect(page.locator(".keys button").first()).toBeInViewport({ ratio: 1 });
    await page.goto("/");
    await page.goto("/scroll.html#prompt");
    await expect(page.locator("#cmd")).toBeInViewport();
  });

  test("the keyboard brings the signing keys and the last file into view", async ({ page }) => {
    await page.goto("/scroll.html");
    await page.keyboard.press("Shift"); // the focus below is the keyboard's
    await page.locator(".keys button").first().focus();
    await expect(page.locator(".sign")).toHaveCSS("opacity", "1");
    await expect(page.locator(".keys button").first()).toBeInViewport({ ratio: 1 });
    const last = page.locator("#files a").last();
    await last.focus();
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test("after the Sign link, Tab goes to the first key", async ({ page }) => {
    await page.goto("/scroll.html");
    await toSigning(page);
    await page.keyboard.press("Tab");
    await expect(page.locator(".keys button").first()).toBeFocused();
  });

  test("the prompt opens projects and contacts, and shows anything else as text", async ({ page }) => {
    await page.goto("/scroll.html");
    const ask = async (text: string) => {
      await page.locator("#cmd").fill(text);
      await page.locator("#cmd").press("Enter");
    };
    const reply = page.locator("#reply");
    await ask("  ");
    await expect(reply).toBeEmpty();
    for (const p of data.projects) {
      await ask(p.id);
      await expect(reply.getByRole("link", { name: `Open ${p.id}` })).toHaveAttribute("href", p.urls.demo ?? p.urls.repo);
    }
    await ask("EMAIL");
    await expect(reply.getByRole("link")).toHaveAttribute("href", /^mailto:/);
    await ask("<img src=x onerror=alert(1)>");
    await expect(reply).toContainText("<img src=x onerror=alert(1)>");
    await expect(reply.locator("img")).toHaveCount(0);
  });

  test("paper gets the whole run and its totals, whatever has been read", async ({ page }) => {
    await page.goto("/scroll.html");
    await expect(page.locator('[data-total="held"]')).toHaveText("0");
    await page.emulateMedia({ media: "print" });
    await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
    await allPrinted(page);
    await totalsMatch(page);
    for (const machine of [".panel", ".keys", "#ask"]) await expect(page.locator(machine)).toBeHidden();
    await page.evaluate(() => dispatchEvent(new Event("afterprint")));
    await expect(page.locator('[data-total="held"]')).toHaveText("0");
  });
});

test("on a small phone the held line is an ordinary section, and its keys work", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/scroll.html");
  await expect(page.locator("#held")).not.toHaveClass(/pin/);
  const key = page.locator(".keys button").last();
  await key.click();
  await expect(page.locator("#stamp")).toHaveText((await key.getAttribute("data-stamp")) as string);
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`${width}px: no overflow, no errors and no request to another site, top to bottom`, async ({ page, baseURL }) => {
    const wrong: string[] = [];
    page.on("pageerror", (e) => wrong.push(e.message));
    page.on("console", (m) => m.type() === "error" && wrong.push(m.text()));
    page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(baseURL as string) && wrong.push(r.url()));
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/scroll.html");
    await readThrough(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(wrong).toEqual([]);
  });
}
