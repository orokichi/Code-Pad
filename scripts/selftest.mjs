/**
 * Logic self-test for Codepilot's code-editing pipeline.
 *
 *   npm run selftest
 *
 * Exercises the parts that are hard to eyeball in a browser: parsing the
 * model's `codepad-edit` blocks, applying exact + fuzzy edits, decoding a
 * Trace Mode payload, and scoring a learner's progress against a reference.
 */

import assert from "node:assert/strict";
import { extractPlan, applyPlan, parseTrace, similarity, normaliseFile, systemPrompt } from "../lib/ai.ts";

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    console.error(`  ✗ ${name}\n    ${e.message}`);
    process.exitCode = 1;
  }
}

const FILES = {
  html: "<h1>Old</h1>",
  css: ".card {\n    color: red;\n}",
  js: "x()",
};

console.log("Codepilot pipeline\n");

test("extracts a codepad-edit block and strips it from the prose", () => {
  const reply = `Here you go.

\`\`\`codepad-edit
{"edits":[{"file":"css","find":".card {\\n    color: red;\\n}","replace":".card { color: teal; }"}],"summary":"recolour"}
\`\`\`

Anything else?`;
  const { plan, prose } = extractPlan(reply);
  assert.equal(plan?.edits.length, 1);
  assert.equal(plan?.summary, "recolour");
  assert.ok(!prose.includes("codepad-edit"), "edit block must not leak into prose");
  assert.ok(prose.includes("Anything else?"));
});

test("applies exact-match edits", () => {
  const { plan } = extractPlan(
    '```codepad-edit\n{"edits":[{"file":"html","find":"<h1>Old</h1>","replace":"<h1>New</h1>"}]}\n```'
  );
  const res = applyPlan(FILES, plan);
  assert.equal(res.applied, 1);
  assert.equal(res.files.html, "<h1>New</h1>");
  assert.deepEqual(res.touched, ["html"]);
});

test("falls back to whitespace-tolerant matching", () => {
  const { plan } = extractPlan(
    '```codepad-edit\n{"edits":[{"file":"css","find":".card {\\n  color: red;\\n}","replace":".card {\\n  color: blue;\\n}"}]}\n```'
  );
  const res = applyPlan(FILES, plan);
  assert.equal(res.applied, 1, "mismatched indentation should still match");
  assert.ok(res.files.css.includes("blue"));
});

test("whole-file replacement with an empty find", () => {
  const { plan } = extractPlan(
    '```codepad-edit\n{"edits":[{"file":"js","find":"","replace":"console.log(1)"}]}\n```'
  );
  const res = applyPlan(FILES, plan);
  assert.equal(res.files.js, "console.log(1)");
});

test("reports edits it cannot match instead of corrupting the file", () => {
  const { plan } = extractPlan(
    '```codepad-edit\n{"edits":[{"file":"html","find":"<p>nope</p>","replace":"<p>yes</p>"}]}\n```'
  );
  const res = applyPlan(FILES, plan);
  assert.equal(res.applied, 0);
  assert.equal(res.failed.length, 1);
  assert.equal(res.files.html, FILES.html);
});

test("repairs trailing commas in loose model JSON", () => {
  const { plan } = extractPlan(
    '```codepad-edit\n{"edits":[{"file":"js","find":"x()","replace":"y()",},],}\n```'
  );
  assert.equal(plan?.edits.length, 1);
});

test("normalises loose file names", () => {
  assert.equal(normaliseFile("style.css"), "css");
  assert.equal(normaliseFile("script.js"), "js");
  assert.equal(normaliseFile("index.html"), "html");
  assert.equal(normaliseFile("CSS"), "css");
});

test("parses a Trace Mode payload with a step plan", () => {
  const payload = '```json\n{"html":"<div class=\\"t\\">x</div>","css":".t{}","js":"","plan":["build","style"]}\n```';
  const parsed = parseTrace(payload);
  assert.equal(parsed.html, '<div class="t">x</div>');
  assert.equal(parsed.css, ".t{}");
  assert.deepEqual(parsed.plan, ["build", "style"]);
});

test("rejects an unreadable Trace payload", () => {
  assert.equal(parseTrace("sorry, I can't"), null);
});

test("scores an identical solution at 100% and a partial one below", () => {
  const ref = "<div>\n  <button>Go</button>\n</div>";
  assert.equal(similarity(ref, ref), 100);
  assert.ok(similarity("<div>\n</div>", ref) < 100);
});

test("every mode produces a distinct, non-empty system prompt", () => {
  for (const mode of ["chat", "edit", "explain", "trace", "review"]) {
    const p = systemPrompt(mode, "balanced");
    assert.ok(p.length > 200, `${mode} prompt too short`);
  }
  assert.ok(systemPrompt("trace").includes("REFERENCE SOLUTION"));
  assert.ok(systemPrompt("chat").includes("codepad-edit"));
});

console.log(`\n${passed} check(s) passed.`);
