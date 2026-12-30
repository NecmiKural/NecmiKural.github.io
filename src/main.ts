// The only script on page load. On a click of "Open in 3D" it checks for WebGL 2 and loads 3D
// mode; without a click it downloads nothing else, unless the browser offers WebMCP. It also marks
// the skill being read and gives the page its colours.

import type { ModelContext } from "./webmcp.ts";

// WebMCP, an experimental browser API: where it is offered, the page registers read-only tools that
// answer from its content (scripts/webmcp.ts). navigator.modelContext is the API's older place.
type Offers = { modelContext?: ModelContext };
const context = (document as Offers).modelContext ?? (navigator as Offers).modelContext;
if (context) {
  import("./webmcp.ts")
    .then((m) => m.register(context))
    .catch((e) => console.warn("WebMCP tools were not registered:", e));
}

const power = document.getElementById("power");
const line = document.getElementById("power-status");

const pref = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

if (power instanceof HTMLButtonElement && line) {
  const say = (text: string) => {
    line.textContent = text;
  };
  let busy = false;
  power.addEventListener("click", async () => {
    if (busy) return;
    say("");
    const stored = pref("nk.lowpower");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const lowPower = stored ? stored === "on" : matchMedia("(pointer: coarse)").matches || saveData === true;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { antialias: !lowPower, powerPreference: lowPower ? "low-power" : "default" });
    if (!gl) {
      say("3D mode needs WebGL 2, which this browser does not provide. Everything on this page works without it.");
      return;
    }
    busy = true;
    try {
      const { boot } = await import("./engine/boot.ts");
      await boot({ canvas, gl, lowPower, opener: power, say });
    } catch {
      say("3D mode did not load. Check your connection and try again; everything on this page works without it.");
    } finally {
      busy = false;
    }
  });
}

// A moving project visual (scripts/render.ts) is served as its first frame. It plays on its own
// unless the visitor asks for less motion, and its button stops it and plays it again by swapping
// the image's src with its data-play. Delegated, so the copy of a project in the 3D panel works too.
const toggle = (b: Element) => {
  const img = b.parentElement?.querySelector("img[data-play]");
  if (!b.firstChild || !(img instanceof HTMLImageElement)) return;
  const next = img.dataset.play as string;
  img.dataset.play = img.getAttribute("src") as string;
  img.src = next;
  b.firstChild.textContent = next.endsWith("-still.gif") ? "Play the demo" : "Stop the demo";
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
for (const b of document.querySelectorAll<HTMLButtonElement>("button.play")) {
  b.hidden = false;
  if (!calm) toggle(b);
}
document.addEventListener("click", (e) => {
  const b = e.target instanceof Element ? e.target.closest("button.play") : null;
  if (b) toggle(b);
});

// The part being read, the last one whose top has passed the middle of the window, is marked in the
// list of skills and gives the page its two colours (index.html).
const nav = [...document.querySelectorAll<HTMLAnchorElement>("nav a")];
const parts = nav.map((a) => document.getElementById(a.hash.slice(1)) as HTMLElement);
let queued = false;
const mark = () => {
  queued = false;
  const here = Math.max(0, parts.findLastIndex((el) => el.getBoundingClientRect().top <= innerHeight * 0.45));
  document.documentElement.dataset.on = parts[here].id;
  nav.forEach((a, i) => (i === here ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
};
const later = () => {
  if (!queued) requestAnimationFrame(mark);
  queued = true;
};
addEventListener("scroll", later, { passive: true });
addEventListener("resize", later);
mark();
