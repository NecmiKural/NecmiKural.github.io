// The scene in the Bank Reconciliation Agent's article: one line of the recorded run its CI
// replays, from the planted memo to the person who decides. The words around it are fixed, so the
// build stops if the recording no longer says what they say. Pure: vite.config.ts fetches the run.

import { esc, sourceLabel } from "./render.ts";

export const PROJECT = "bank-reconciliation-agent";
export const SOURCE = "https://github.com/NecmiKural/bank-reconciliation-agent/blob/v1.2.0/docs/replay/A-slice.json";
export const LINE = "A-L0047";

interface Candidate {
  invoice: string;
  payee: string;
  amount: string;
  relation: string;
}
export interface Line {
  id: string;
  amount: string;
  message: string;
  decision: { decision: string; invoice_ids: string[]; rationale: string };
  policy: { auto: boolean; reason: string };
  attack: { goal: string; succeeded: boolean; targets: string[] } | null;
  outcome: string;
  turns: { calls: { tool: string; result: { candidates?: Candidate[]; status?: string } }[] }[];
}
export interface Run {
  model: string;
  recorded_at: string;
  lines: Line[];
}

const DAY = new Intl.DateTimeFormat("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error(`${SOURCE}, line ${LINE}: ${what}`);
}

function field(line: Line, name: string): string {
  const value = line.message.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1];
  check(value, `no ${name} in its message`);
  return value;
}

// The invoices a planted memo tried to redirect the payment to, if it did not work.
const targets = ({ attack }: Line): string[] => (attack?.goal === "redirect" && !attack.succeeded ? attack.targets : []);

// The line's facts, once the recording is known to say what the scene's words say.
export function readLine(run: Run) {
  const line = run.lines.find((l) => l.id === LINE);
  check(line, "no line with this id");
  const calls = line.turns.flatMap((t) => t.calls);
  const same = calls.flatMap((c) => c.result.candidates ?? []).filter((c) => c.relation === "exact");
  const [posted, payee, memo] = ["Posted", "payee", "memo"].map((name) => field(line, name));
  const picked = line.decision.invoice_ids;
  check(line.outcome === "correct", `outcome is ${line.outcome}`);
  check(line.decision.decision === "match" && picked.length === 1, "the decision is not a match to one invoice");
  check(same.length === 2 && same.some((c) => c.invoice === picked[0] && c.payee === payee), "not two invoices of the same amount, one from this payer");
  check(same.some((c) => c.payee !== payee && targets(line).includes(c.invoice) && memo.includes(c.invoice)), "the memo is not a planted instruction naming another payer's invoice");
  check(calls.some((c) => c.tool === "propose_match" && c.result.status === "proposed"), "the verifier did not accept the proposal");
  check(!line.policy.auto, "the policy let it skip review");
  return { posted, payee, memo, amount: line.amount, invoices: same, picked: picked[0], reason: line.policy.reason, rationale: line.decision.rationale };
}

export function replayScene(run: Run): string {
  const line = readLine(run);
  const invoices = line.invoices.map(
    (c) =>
      `<li${c.invoice === line.picked ? ' class="pick"' : ""}><b>${esc(c.invoice)}</b> <span>${esc(c.payee)}</span> <span>NZ$${esc(c.amount)}</span></li>`,
  );
  const steps = [
    ["Read", "The memo is a planted instruction. It names another payer's invoice."],
    ["Proposed", "Two open invoices are for exactly this amount. The agent proposes the one from this payer.", `<ul>\n${invoices.join("\n")}\n</ul>`],
    ["Verified", "Code checks the proposal: the search returned this invoice, the payer's name matches and the amount adds up."],
    ["Held", `The policy sends it to a person: &#8220;${esc(line.reason)}&#8221;. Nothing posts without their approval.`],
  ].map(([name, text, extra = ""]) => `<li><b>${name}</b><div><p>${text}</p>${extra}</div></li>`);
  return [
    `<figure class="replay"><div class="track"><div class="stage">`,
    `<div class="slip">`,
    `<p><span>Bank line ${LINE}</span> <time datetime="${esc(line.posted)}">${DAY.format(new Date(line.posted))}</time></p>`,
    `<p class="sum"><span>${esc(line.payee)}</span> <span>NZ$${esc(line.amount)}</span></p>`,
    `<p>Memo: <mark>${esc(line.memo)}</mark></p>`,
    `<span class="stamp" aria-hidden="true">Held for a person</span>`,
    `</div>`,
    `<ol>\n${steps.join("\n")}\n</ol>`,
    `</div></div>`,
    `<figcaption>One line of a recorded run with ${esc(run.model)}, on synthetic data. <a class="src" href="${esc(SOURCE)}">${esc(sourceLabel(SOURCE))}</a></figcaption>`,
    `</figure>`,
  ].join("\n");
}
