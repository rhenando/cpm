import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
const compile = file => ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modelExports = {};
vm.runInNewContext(compile("../src/lib/page-model.ts"), { exports: modelExports, URL, require(name) {
  if (name.endsWith("page-fields.json")) return { default: { home: [{ id: "hero", kind: "image", value: "/hero.webp", label: "Hero" }] } };
  if (name.endsWith("/site")) return { pages: [] };
  if (name.endsWith("/team")) return { defaultTeam: [] };
  throw new Error(name);
} });
function actions({ denied = false, failure = false } = {}) {
  const calls = { writes: [], rpc: [], invalidated: [] };
  const exports = {};
  vm.runInNewContext(compile("../src/app/admin/cms-actions.ts"), { exports, URL, FormData, File, crypto, require(name) {
    if (name === "next/navigation") return { redirect(path) { throw new Error(`REDIRECT:${path}`); } };
    if (name === "next/cache") return { revalidatePath(path) { calls.invalidated.push(path); } };
    if (name === "@/lib/page-model") return modelExports;
    if (name === "@/data/site") return { getDocBySlug() {} };
    if (name === "@/data/team") return { defaultTeam: [] };
    if (name === "@/lib/cms") return { defaultSiteSettings: {} };
    if (name === "@/lib/admin") return { async requireAdmin() {
      if (denied) throw new Error("Unauthorized");
      return { user: { id: "admin" }, supabase: {
        from(table) { return { async upsert(payload) { calls.writes.push({ table, payload }); return { error: failure ? {} : null }; } }; },
        async rpc(name, payload) { calls.rpc.push({ name, payload }); return { error: failure ? {} : null }; }
      } };
    } };
    throw new Error(name);
  } });
  return { exports, calls };
}
function form(intent = "draft") {
  const data = new FormData();
  for (const [key, value] of Object.entries({ slug: "home", title: "Edited home", description: "Description", content: "", image: "/social.webp", hero: "/new-hero.webp", intent })) data.set(key, value);
  return data;
}
test("draft save is private and never publishes or invalidates public pages", async () => {
  const { exports, calls } = actions();
  await assert.rejects(exports.savePage(form()), /success=draft/);
  assert.equal(calls.writes[0].table, "page_drafts");
  assert.equal(calls.writes[0].payload.payload.layout_fields.hero, "/new-hero.webp");
  assert.equal(calls.rpc.length, 0);
  assert.equal(calls.invalidated.length, 0);
});
test("publish uses atomic history operation and invalidates home and sitemap", async () => {
  const { exports, calls } = actions();
  await assert.rejects(exports.savePage(form("publish")), /success=published/);
  assert.equal(calls.rpc[0].name, "publish_website_page");
  assert.deepEqual(calls.invalidated, ["/", "/sitemap.xml"]);
});
test("failed publication reports failure without invalidating public content", async () => {
  const { exports, calls } = actions({ failure: true });
  await assert.rejects(exports.savePage(form("publish")), /error=save-failed/);
  assert.equal(calls.invalidated.length, 0);
});
test("unauthorized writes are rejected before reaching storage", async () => {
  const { exports, calls } = actions({ denied: true });
  await assert.rejects(exports.savePage(form()), /Unauthorized/);
  assert.equal(calls.writes.length, 0);
  assert.equal(calls.rpc.length, 0);
});
test("page URLs reject executable schemes and protocol-relative URLs", async () => {
  for (const url of ["javascript:alert(1)", "//evil.example/a", "data:text/html,test", "/\\evil.example"]) assert.equal(modelExports.safeContentUrl(url), false, url);
  assert.equal(modelExports.safeContentUrl("/images/logo.webp", true), true);
  assert.equal(modelExports.safeContentUrl("https://example.com/logo.webp", true), true);
  assert.equal(modelExports.safeContentUrl("#consultation"), true);
  assert.equal(modelExports.safeContentUrl("#consultation", true), false);
  const { exports, calls } = actions();
  const data = form(); data.set("hero", "javascript:alert(1)");
  await assert.rejects(exports.savePage(data), /error=invalid-content/);
  assert.equal(calls.writes.length, 0);
});
test("new page addresses cannot shadow system routes or traverse directories", () => {
  for (const slug of ["admin", "api", "auth", "home", "blog", "new", "../admin", "foo/bar", "Foo", "foo?bar"]) assert.equal(modelExports.validPageSlug(slug), false, slug);
  assert.equal(modelExports.validPageSlug("landlord-guide-2027"), true);
});
test("all existing layout destinations pass validation unchanged", () => {
  const catalog = JSON.parse(readFileSync(new URL("../src/data/page-fields.json", import.meta.url), "utf8"));
  for (const [slug, fields] of Object.entries(catalog)) for (const field of fields) {
    if (field.kind !== "text") assert.equal(modelExports.safeContentUrl(field.value, field.kind === "image"), true, `${slug}: ${field.id}`);
  }
});
