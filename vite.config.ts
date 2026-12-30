import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { defineConfig, type Plugin } from "vite";
import { fetchLatest, LEFT_OUT } from "./scripts/latest.ts";
import { PROJECT, replayScene, SOURCE, type Run } from "./scripts/replay.ts";
import { crawlerFiles, firstFrame, imageSize, renderPage, type Latest, type Portfolio, type Scenes, type Sizes } from "./scripts/render.ts";
import { askCards, CAPTURED, RAG, renderScroll, type Captures } from "./scripts/scroll.ts";

// Renders index.html and scroll.html from the vendored content file. The project visuals are fetched from their
// repos at the pinned commit into public/visuals, so the site serves them itself; a GIF also
// gets a still of its first frame, shown until it plays. The recorded run behind the RECON scene
// and scroll mode is fetched the same way, at its tag. The "Latest" strip is fetched too, and
// left out (with a warning) when any of its requests fails.
function portfolio(): Plugin {
  let data: Portfolio;
  let sizes: Sizes = {};
  let latest: Latest | null = null;
  let run: Run;
  let scenes: Scenes = {};
  let captures: Captures = {};
  return {
    name: "portfolio",
    async buildStart() {
      data = JSON.parse(await readFile("content/portfolio.json", "utf8"));
      await rm(LEFT_OUT, { force: true });
      const fetchingLatest = fetchLatest(data)
        .then((latest) => latest ?? Promise.reject(new Error("no release or Hub update to show")))
        .catch(async (e: Error) => {
          await writeFile(LEFT_OUT, e.message);
          this.warn(`Latest strip left out: ${e.message}`);
          if (process.env.GITHUB_ACTIONS) console.log(`::warning::Latest strip left out: ${e.message}`);
          return null;
        });
      await rm("public/visuals", { recursive: true, force: true }); // no file left from an earlier build
      await mkdir("public/visuals", { recursive: true });
      const fetched = await Promise.all(
        data.projects
          .flatMap((p) => p.visuals.map(({ url }, i) => ({ p, url, name: i ? `${p.id}-${i + 1}` : p.id })))
          .map(async ({ p, url, name }) => {
            if (!/^https:\/\/raw\.githubusercontent\.com\/NecmiKural\/[\w.-]+\/[0-9a-f]{40}\/[\w./-]+\.(svg|png|gif)$/.test(url) || url.includes("..")) {
              throw new Error(`${p.id}: visual is not a file in a NecmiKural repo at a pinned commit: ${url}`);
            }
            const res = await fetch(url, { redirect: "error" });
            if (!res.ok) throw new Error(`${p.id}: ${url} returned ${res.status}`);
            const bytes = new Uint8Array(await res.arrayBuffer());
            const { kind, width, height } = imageSize(bytes, url);
            if (!url.endsWith(`.${kind}`)) throw new Error(`${p.id}: ${url} is not a ${kind} file`);
            const file = `${name}.${kind}`;
            await writeFile(`public/visuals/${file}`, bytes);
            let still: string | undefined;
            if (kind === "gif") {
              still = `${name}-still.gif`;
              await writeFile(`public/visuals/${still}`, firstFrame(bytes, url));
            }
            return [url, { width, height, file, still }] as const;
          }),
      );
      sizes = Object.fromEntries(fetched);
      const recording = await fetch(SOURCE.replace("github.com", "raw.githubusercontent.com").replace("/blob/", "/"), { redirect: "error" });
      if (!recording.ok) throw new Error(`${SOURCE} returned ${recording.status}`);
      run = await recording.json();
      captures = Object.fromEntries(await Promise.all(CAPTURED.map(async (id) => [id, await readFile(`public/visuals/${id}.svg`, "utf8")])));
      scenes = { [PROJECT]: replayScene(run), ai: askCards(captures[RAG]) };
      latest = await fetchingLatest;
    },
    transformIndexHtml: { order: "post", handler: (html, { path }) => (path === "/scroll.html" ? renderScroll(html, data, sizes, run, captures) : renderPage(html, data, sizes, latest, scenes)) },
    // robots.txt, sitemap.xml and llms.txt, from the same content as the page.
    generateBundle() {
      for (const [fileName, source] of Object.entries(crawlerFiles(data))) this.emitFile({ type: "asset", fileName, source });
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [portfolio()],
  // The 3D chunk is budgeted in gzip by scripts/check-size.ts; this only quiets the minified-size warning.
  build: { modulePreload: { polyfill: false }, chunkSizeWarningLimit: 700, rolldownOptions: { input: ["index.html", "scroll.html"] } },
});
