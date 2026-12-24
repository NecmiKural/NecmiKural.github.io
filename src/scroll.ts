// The only script of scroll.html. It inks the rows as they pass the print head, blows the held
// line's memo up over the window and lets it fall back into its field, moves the strip of projects
// sideways, and answers the signing keys and the prompt. Without it, and with reduced motion, the
// page is the finished printout; the styles are in scroll.html.

export {}; // a module, so its names are its own

const one = <T extends HTMLElement>(css: string) => document.querySelector(css) as T;
const all = <T extends HTMLElement = HTMLElement>(css: string) => [...document.querySelectorAll<T>(css)];
const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const top = (e: Element) => e.getBoundingClientRect().top;

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
root.classList.toggle("live", !calm);

// ---- the run: the paper moves with the page, and a row is inked as it passes the head
const HEAD = 0.68; // of the window's height
const rows = all(".row");
const cells = all(".trace i");
const totals = all("[data-total]");
const head = one(".head");
let printed = 0;

const land = () => {
  const { classList, dataset } = rows[printed];
  classList.add("on");
  cells[printed].className = `${dataset.kind}${"order" in dataset ? " order" : ""}`;
  printed += 1;
};
// The totals count the rows printed so far; on paper every row is printed.
const total = (count: number) => {
  const done = rows.slice(0, count).map((r) => r.dataset);
  for (const b of totals) b.textContent = String(done.filter((d) => (b.dataset.total === "order" ? "order" in d : d.kind === b.dataset.total)).length);
};
addEventListener("beforeprint", () => total(rows.length));
addEventListener("afterprint", () => total(printed));
const print = () => {
  const y = innerHeight * HEAD;
  const before = printed;
  while (printed < rows.length && (calm || rows[printed].getBoundingClientRect().bottom <= y)) land();
  if (printed !== before || !printed) total(printed);
  const row = rows[printed];
  const box = row?.getBoundingClientRect();
  const k = box ? clamp((y - box.top) / box.height) : 0;
  head.classList.toggle("go", k > 0);
  if (!row || !box) return;
  row.style.setProperty("--k", String(k));
  const ink = (row.firstElementChild as Element).getBoundingClientRect();
  head.style.transform = `translate(${ink.left + ink.width * k}px, ${box.top}px)`;
};

// ---- the two sections that hold still while the page scrolls (section.pin). Each must fit in the
// window; where it does not, and with reduced motion, it is an ordinary section.
const held = one("#held");
const files = one("#files");
const keys = all<HTMLButtonElement>(".keys button");
const stage = one("#held .stage");
const slip = one(".slip");
const memo = one(".memo-box");
const flood = one(".flood");
const strip = one(".strip");
const panel = one(".panel");
const pinned = (section: HTMLElement) => section.classList.contains("pin");
const travel = (section: HTMLElement) => section.offsetHeight - (section.firstElementChild as HTMLElement).offsetHeight;
const progress = (section: HTMLElement) => clamp(-top(section) / travel(section));
const sideways = () => Math.max(0, strip.offsetWidth - root.clientWidth);
const SIGNED_FROM = 0.86; // of the held line's scroll: its keys are in full view
const EDGE = 0.03; // the strip rests this much of its scroll at each end

// How the memo gets from its field to the whole window, and where its field is.
let memoTo = { size: 1, x: 0, y: 0 };
let field: number[] = [];
const measure = () => {
  for (const e of [stage, memo, flood, strip]) e.removeAttribute("style");
  if (calm) return;
  for (const section of [held, files]) section.classList.add("pin");
  const room = stage.offsetHeight - panel.offsetHeight;
  held.classList.toggle("pin", slip.offsetHeight <= room);
  files.classList.toggle("pin", all(".file").every((f) => f.scrollHeight <= f.clientHeight));
  if (!pinned(held)) return;
  const s = stage.getBoundingClientRect();
  const m = memo.getBoundingClientRect();
  const size = Math.min((s.width * 0.9) / m.width, (room * 0.86) / m.height);
  memoTo = { size, x: (s.width - m.width * size) / 2 - (m.left - s.left), y: (room - m.height * size) / 2 - (m.top - s.top) };
  field = [m.top - s.top, s.right - m.right, s.bottom - m.bottom, m.left - s.left];
};
const order = () => {
  if (!pinned(held)) return;
  const p = progress(held);
  const drop = smooth(clamp((p - 0.05) / 0.06));
  const back = smooth(clamp((p - 0.4) / 0.2));
  stage.style.setProperty("--p", p.toFixed(4));
  stage.style.pointerEvents = p < SIGNED_FROM ? "none" : ""; // no signing what cannot be seen yet
  memo.style.opacity = String(clamp((p - 0.08) / 0.03));
  memo.style.transform = `translate(${memoTo.x * (1 - back)}px, ${memoTo.y * (1 - back)}px) scale(${1 + (memoTo.size - 1) * (1 - back)})`;
  flood.style.clipPath = back > 0 ? `inset(${field.map((v) => `${v * back}px`).join(" ")})` : `inset(0 0 ${100 - drop * 100}% 0)`;
};
const slide = () => {
  if (pinned(files)) strip.style.transform = `translateX(${-sideways() * clamp((progress(files) - EDGE) / (1 - 2 * EDGE))}px)`;
};

// A key or a project reached by Tab before it has come into view brings the page to it, at once:
// Safari's own scroll to the focused element would stop a smooth one halfway.
one(".sign").addEventListener("focusin", () => {
  if (!pinned(held) || progress(held) >= SIGNED_FROM) return;
  held.scrollIntoView(); // to its scroll margin
  paint();
});
strip.addEventListener("focusin", (e) => {
  const target = e.target as Element;
  if (!pinned(files) || !target.matches(":focus-visible")) return;
  const box = target.getBoundingClientRect();
  if (box.left >= 0 && box.right <= root.clientWidth) return;
  const left = box.left - strip.getBoundingClientRect().left - (root.clientWidth - box.width) / 2;
  const p = EDGE + clamp(left / sideways()) * (1 - 2 * EDGE);
  scrollTo(0, files.offsetTop + travel(files) * p);
  paint();
});

// ---- the visitor's signature
const stamp = one("#stamp");
let signed = false;
for (const key of keys) {
  key.addEventListener("click", () => {
    for (const k of keys) k.setAttribute("aria-pressed", String(k === key));
    signed = true;
    stamp.textContent = key.dataset.stamp as string;
    if (!calm) stamp.animate([{ transform: "scale(1.35)", opacity: 0 }, {}], { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" });
    one("#verdict").textContent = key.dataset.verdict as string;
    one("#receipt").textContent = key.dataset.receipt as string;
    tell();
  });
}

// ---- the machine's front panel
const jobs = all<HTMLAnchorElement>(".panel nav a").map((a) => [a, one(a.hash)] as const);
const status = one("#status");
const tell = () => {
  const here = jobs.findLast(([, section]) => top(section) < innerHeight / 2)?.[0];
  for (const [a] of jobs) a === here ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
  if (!printed) status.textContent = "Ready";
  else if (printed < rows.length) status.textContent = `Printing line ${printed} of ${rows.length}`;
  else status.textContent = signed ? "All lines printed" : `Stopped: ${status.dataset.held} needs your signature`;
};

let due = false;
const paint = () => {
  due = false;
  print();
  order();
  slide();
  tell();
};
const again = () => {
  measure();
  paint();
};
addEventListener("scroll", () => {
  if (!due) requestAnimationFrame(paint);
  due = true;
}, { passive: true });
addEventListener("resize", again);
again();
// Holding two sections still has made the page longer, so a link to one of its parts is followed
// again; a reload or the Back button keeps the place the browser restores.
const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
if (location.hash && visit.type === "navigate") document.getElementById(location.hash.slice(1))?.scrollIntoView();

// ---- the prompt
const names = all<HTMLOptionElement>("#names option");
one("#ask").addEventListener("submit", (e) => {
  e.preventDefault();
  const said = one<HTMLInputElement>("#cmd").value.trim();
  const want = said.toLowerCase();
  if (!want) return;
  const hit = names.find((o) => o.value === want || o.dataset.also === want) ?? names.find((o) => o.value.includes(want));
  if (!hit) {
    one("#reply").textContent = `No job called ${said}. Try nunchi, sofra or recon.`;
    return;
  }
  const a = document.createElement("a");
  a.href = hit.dataset.url as string;
  a.textContent = `Open ${hit.value}`;
  one("#reply").replaceChildren(`${hit.dataset.says}. `, a);
  a.focus();
});
