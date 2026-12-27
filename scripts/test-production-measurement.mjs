import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const compiled = ts.transpileModule(readFileSync("next.config.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS }
}).outputText;
function load(env) {
  const exports = {};
  runInNewContext(compiled, { exports, process: { env }, URL });
  return exports.default;
}
for (const id of [undefined, "", "invalid", " G-TEST123 "]) {
  assert.throws(() => load({ VERCEL_ENV: "production", NEXT_PUBLIC_GA_MEASUREMENT_ID: id }), /Production analytics requires/);
}
assert.doesNotThrow(() => load({ VERCEL_ENV: "preview" }));
assert.doesNotThrow(() => load({}));
const config = load({ VERCEL_ENV: "production", NEXT_PUBLIC_GA_MEASUREMENT_ID: "G-TEST123" });
const redirects = await config.redirects();
for (const slug of ["dubai-subletting-legal-process", "rera-compliant-late-rent-recovery-guide-dubai"]) {
  const index = redirects.findIndex(rule => rule.source === `/${slug}`);
  assert.ok(index >= 0);
  assert.equal(redirects[index].destination, `https://www.cordovaproperty.com/blog/${slug}`);
  assert.equal(redirects[index].permanent, true);
  assert.ok(index < redirects.findIndex(rule => rule.source === "/:path*"), "Legacy article destination must precede host normalization");
}
console.log("Production measurement guard and historical article redirects passed.");
