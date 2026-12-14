import Form from "next/form";
import Link from "@/components/app-link";
import { managedPages, publicPagePath } from "@/lib/page-model";
import { requireAdmin } from "@/lib/admin";
import { getTeam } from "@/lib/cms";
export const dynamic = "force-dynamic";
export default async function PagesAdminPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; error?: string; success?: string }> }) {
  const { supabase } = await requireAdmin();
  const query = await searchParams;
  const [published, drafts] = await Promise.all([supabase.from("page_overrides").select("slug,title,updated_at"), supabase.from("page_drafts").select("slug,payload,updated_at")]);
  const all = new Map(managedPages.map(page => [page.slug, { slug: page.slug, title: page.title, live: true, draft: false, modified: "" }]));
  for (const member of await getTeam()) if (!all.has(member.href.slice(1))) all.set(member.href.slice(1), { slug: member.href.slice(1), title: member.name, live: true, draft: false, modified: "" });
  for (const page of published.data || []) all.set(page.slug, { ...page, live: true, draft: false, modified: page.updated_at });
  for (const page of drafts.data || []) all.set(page.slug, { slug: page.slug, title: page.payload.title, live: all.get(page.slug)?.live || false, draft: true, modified: page.updated_at });
  const filtered = [...all.values()].filter(page => (!query.q || `${page.title} ${page.slug}`.toLowerCase().includes(query.q.toLowerCase())) && (!query.status || (query.status === "draft" ? page.draft : page.live)));
  return <main className="mx-auto max-w-6xl p-5 sm:p-10"><div className="flex items-center justify-between gap-4"><div><h1 className="text-3xl font-bold">Pages</h1><p className="mt-3 text-sm text-slate-500">Manage website pages, including the homepage and landing pages.</p></div><Link href="/admin/pages/new" className="shrink-0 rounded-md bg-[#191c33] px-4 py-3 text-sm font-bold text-white">Add page</Link></div>
    {published.error || drafts.error ? <p role="alert" className="mt-5 bg-amber-50 p-4 text-sm text-amber-900">CMS storage is unavailable. Apply supabase/website-admin.sql after cms.sql and verify administrator access.</p> : null}
    {query.error ? <p role="alert" className="mt-5 bg-red-50 p-4 text-red-800">Invalid page. Use a unique page address.</p> : null}
    {query.success ? <p role="status" className="mt-5 bg-emerald-50 p-4 text-emerald-800">Saved page content removed.</p> : null}
    <Form action="/admin/pages" className="my-6 flex flex-wrap gap-3"><input name="q" aria-label="Search pages" placeholder="Search pages…" defaultValue={query.q} className="min-w-0 flex-1 rounded border bg-white px-3 py-2" /><select name="status" aria-label="Publication status" defaultValue={query.status || ""} className="rounded border bg-white px-3 py-2"><option value="">All pages</option><option value="published">Published</option><option value="draft">With drafts</option></select><button className="rounded border bg-white px-4 py-2">Filter</button></Form>
    <div className="overflow-x-auto rounded-lg border bg-white"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-slate-500"><tr><th className="p-4">Title</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr></thead><tbody>{filtered.map(page => <tr key={page.slug} className="border-b last:border-0"><td className="p-4"><Link href={`/admin/pages/${page.slug}`} className="font-semibold">{page.title}</Link><p className="mt-1 text-xs text-slate-500">{publicPagePath(page.slug)}</p></td><td className="p-4"><span className={`rounded px-2 py-1 text-xs ${page.draft ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{page.draft ? page.live ? "Draft changes" : "Draft" : "Published"}</span></td><td className="p-4"><div className="flex gap-4"><Link href={`/admin/pages/${page.slug}`} className="font-semibold underline">Edit</Link>{page.live ? <a href={publicPagePath(page.slug)} target="_blank" rel="noreferrer" className="text-slate-500">View ↗</a> : null}</div></td></tr>)}</tbody></table>{!filtered.length ? <p className="p-8 text-center text-slate-500">No pages match your filters.</p> : null}</div><p className="mt-4 text-xs text-slate-500">{filtered.length} pages</p></main>;
}
