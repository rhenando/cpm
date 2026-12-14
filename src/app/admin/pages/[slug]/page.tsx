import { FormLoadingOverlay } from "@/components/form-loading-overlay";
import Link from "@/components/app-link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getTeam } from "@/lib/cms";
import { layoutFields, pageSource, publicPagePath, type PageContent } from "@/lib/page-model";
import { savePage, restoreRevision, resetPage } from "../../cms-actions";
import { EditorButtons, UnsavedChanges } from "../../editor-controls";
export const dynamic = "force-dynamic";
const input = "w-full rounded-md border border-slate-300 bg-white p-3 text-sm font-normal";
export default async function EditPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string; success?: string }> }) {
  const { supabase } = await requireAdmin();
  const { slug } = await params;
  const [published, draft, history] = await Promise.all([
    supabase.from("page_overrides").select("*").eq("slug", slug).maybeSingle(),
    supabase.from("page_drafts").select("payload,updated_at").eq("slug", slug).maybeSingle(),
    supabase.from("page_revisions").select("id,created_at").eq("slug", slug).order("created_at", { ascending: false }).limit(20)
  ]);
  const member = (await getTeam()).find(item => item.href === `/${slug}`);
  const source = pageSource(slug) || (member ? { slug, title: member.name, description: member.summary, content: member.summary, image: member.image, layout_fields: {} } : undefined);
  const page = (draft.data?.payload || published.data || source) as PageContent | undefined;
  if (!page) notFound();
  const fields = layoutFields[slug] || [];
  const query = await searchParams;
  return <main className="mx-auto max-w-6xl p-5 sm:p-10">
    <UnsavedChanges />
    <Link href="/admin/pages" className="text-sm text-slate-500">← All pages</Link>
    <div className="my-6 flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs uppercase tracking-widest text-slate-500">{draft.data ? "Unpublished draft" : "Published page"}</p><h1 className="mt-2 text-3xl font-bold">{page.title}</h1><p className="mt-2 text-sm text-slate-500">{publicPagePath(slug)}</p></div><a href={publicPagePath(slug)} target="_blank" rel="noreferrer" className="rounded-md border bg-white px-4 py-2 text-sm">View live page ↗</a></div>
    {query.error ? <p role="alert" className="mb-5 rounded border border-red-200 bg-red-50 p-4 text-red-800">{query.error === "invalid-content" ? "Enter a title and valid image/link URLs. Images support local paths or HTTPS URLs." : query.error === "confirmation" ? "Enter the exact page slug to confirm removal." : "The change could not be saved. Check your connection, administrator permissions, and the website-admin database migration, then retry."}</p> : null}
    {query.success ? <p role="status" className="mb-5 rounded border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">{query.success === "published" ? "Changes published to the website." : query.success === "restored" ? "Revision restored as a draft. Review it before publishing." : "Draft saved. The live page has not changed."}</p> : null}
    {draft.error || history.error || published.error ? <p role="alert" className="mb-5 bg-amber-50 p-4 text-sm text-amber-900">CMS storage is unavailable. Apply supabase/website-admin.sql after cms.sql and check your administrator permissions.</p> : null}
    <form action={savePage} className="grid gap-6 rounded-lg border bg-white p-5 sm:p-8"><FormLoadingOverlay label="Saving changes..." />
      <input type="hidden" name="slug" value={slug} />
      <h2 className="text-xl font-bold">Page details & search appearance</h2>
      {member ? <p className="text-sm text-slate-500">Edit the biography here. Names, roles, profile photos and summaries are managed in <Link href="/admin/collections/team" className="underline">Team</Link>.</p> : null}
      <label className="grid gap-2 text-sm font-semibold">{fields.length || member ? "Search title" : "Page title / search title"}<input name="title" required maxLength={200} defaultValue={page.title} className={input} /></label>
      <label className="grid gap-2 text-sm font-semibold">Search description<textarea name="description" rows={3} defaultValue={page.description} className={input} /></label>
      <label className="grid gap-2 text-sm font-semibold">{fields.length ? "Social sharing image URL" : "Hero / social image URL"}<input name="image" defaultValue={page.image} className={input} placeholder="/images/example.webp or https://…" /></label>
      {fields.length ? <>
        <div className="border-t pt-6"><h2 className="text-xl font-bold">Page sections</h2><p className="mt-2 text-sm leading-6 text-slate-500">Edit the page content, images and links below. The existing layout is preserved. Copy image URLs from the <Link href="/admin/media" target="_blank" className="underline">media library</Link>.</p></div>
        {fields.map((field, index) => <label key={field.id} className="grid gap-2 border-b border-slate-100 pb-5 text-sm font-semibold"><span className="text-slate-500">{index + 1}. {field.label}</span>{field.kind === "text" && field.value.length > 120 ? <textarea name={field.id} rows={4} defaultValue={page.layout_fields?.[field.id] ?? field.value} className={input} /> : <input name={field.id} required={field.kind !== "text"} defaultValue={page.layout_fields?.[field.id] ?? field.value} className={input} />}</label>)}
        <input type="hidden" name="content" value={page.content} />
      </> : <label className="grid gap-2 text-sm font-semibold">Page content<span className="text-xs font-normal text-slate-500">Separate paragraphs with blank lines. Use short headings and lines starting with a dash for lists. HTML is displayed as text.</span><textarea name="content" rows={22} defaultValue={page.content} className={input} /></label>}
      <Link href={`/admin/pages/${slug}/preview`} target="_blank" className="text-sm font-semibold underline">Preview saved draft ?</Link>
      <p className="text-xs text-slate-500">Save your draft before previewing.</p>
      <EditorButtons />
    </form>
    <section className="mt-7 rounded-lg border bg-white p-6"><h2 className="text-lg font-bold">Revision history</h2><p className="mt-2 text-sm text-slate-500">Publishing keeps the previous live version. Restoring creates a draft.</p>{history.data?.length ? history.data.map(revision => <form key={revision.id} action={restoreRevision} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm"><FormLoadingOverlay label="Restoring revision..." /><input type="hidden" name="slug" value={slug} /><input type="hidden" name="revision" value={revision.id} /><span>{new Date(revision.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dubai" })} Dubai time</span><button className="font-semibold underline">Restore as draft</button></form>) : <p className="mt-4 text-sm text-slate-500">No earlier published versions.</p>}</section>
    <details className="mt-7 rounded-lg border border-red-200 bg-white p-6"><summary className="cursor-pointer font-semibold text-red-800">{source ? "Restore original website content" : "Remove this page"}</summary><p className="mt-3 text-sm">{source ? "Removes your saved overrides and draft. The original website content will be shown." : "Removes the live page and its draft. Remove its navigation links separately."} Enter <strong>{slug}</strong> to confirm.</p><form action={resetPage} className="mt-4 flex flex-wrap gap-3"><FormLoadingOverlay label="Updating page..." /><input type="hidden" name="slug" value={slug} /><input name="confirm" required aria-label="Page slug confirmation" className="rounded border px-3 py-2" /><button className="rounded bg-red-700 px-4 py-2 text-sm text-white">{source ? "Restore original" : "Remove page"}</button></form></details>
  </main>;
}
