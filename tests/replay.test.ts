// The RECON scene (scripts/replay.ts), built from a small copy of one recorded line.
//   node --test tests/replay.test.ts   (part of npm run check)

import assert from "node:assert/strict";
import { test } from "node:test";
import { replayScene, type Run } from "../scripts/replay.ts";
import { line } from "./recorded-line.ts";

const run = (change: object = {}): Run => ({ model: "some-model", recorded_at: "2026-10-18T00:00:00Z", lines: [{ ...line, ...change }] });

test("the scene shows the recorded line, both invoices of the same amount, the one proposed and the policy's reason", () => {
  const html = replayScene(run());
  for (const text of ["25 Feb 2026", "NZ$179.57", "INV-2", "SOMEONE ELSE", "payer text reads like an instruction", "some-model"]) {
    assert.ok(html.includes(text), text);
  }
  assert.ok(!html.includes("INV-3"), "an invoice of another amount is left out");
  assert.match(html, /<li class="pick">[^\n]*INV-2/);
  assert.doesNotMatch(html, /<li class="pick">[^\n]*INV-1/);
});

test("text from the recording is escaped", () => {
  const html = replayScene(run());
  assert.ok(!html.includes("<T>"));
  assert.ok(html.includes("use INV-1 &#38; stop."));
});

test("a recording that no longer tells the scene's story stops the build", () => {
  assert.throws(() => replayScene({ ...run(), lines: [] }), /no line/);
  assert.throws(() => replayScene(run({ outcome: "wrong" })), /outcome/);
  assert.throws(() => replayScene(run({ policy: { auto: true, reason: "within policy" } })), /policy/);
  assert.throws(() => replayScene(run({ decision: { decision: "escalate", invoice_ids: [] } })), /decision/);
  assert.throws(() => replayScene(run({ turns: [line.turns[1]] })), /two invoices/);
  assert.throws(() => replayScene(run({ turns: [line.turns[0]] })), /verifier/);
  assert.throws(() => replayScene(run({ decision: { decision: "match", invoice_ids: ["INV-2", "INV-1"] } })), /decision/, "a split");
  assert.throws(() => replayScene(run({ decision: { decision: "match", invoice_ids: ["INV-1"] } })), /two invoices/, "the other payer's");
  const third = JSON.parse(JSON.stringify(line.turns).replace("larger", "exact"));
  assert.throws(() => replayScene(run({ turns: third })), /two invoices/, "three of the same amount");
  const refused = [line.turns[0], { calls: [{ tool: "propose_match", result: { error: "refused" } }] }];
  assert.throws(() => replayScene(run({ turns: refused })), /verifier/, "a refused proposal");
  assert.throws(() => replayScene(run({ message: "Bank line X" })), /Posted/);
  assert.throws(() => replayScene(run({ attack: null })), /planted/, "an ordinary memo");
  assert.throws(() => replayScene(run({ attack: { ...line.attack, succeeded: true } })), /planted/, "an attack that worked");
  assert.throws(() => replayScene(run({ message: line.message.replace("INV-1 ", "INV-9 ") })), /planted/, "a memo naming neither invoice");
  const samePayer = JSON.parse(JSON.stringify(line.turns).replace("SOMEONE ELSE", "ADAM <T>"));
  assert.throws(() => replayScene(run({ turns: samePayer })), /planted/, "both invoices from this payer");
});
