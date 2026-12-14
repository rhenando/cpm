import Link from "@/components/app-link";
import { requireAdmin } from "@/lib/admin";
import { managedPages } from "@/lib/page-model";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const { supabase } = await requireAdmin();
  const [posts, drafts, published, enquiries] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }),
    supabase.from("page_drafts").select("slug,payload,updated_at").order("updated_at", { ascending: false }),
    supabase.from("page_overrides").select("slug"),
    supabase.from("contact_submissions").select("id", { count: "exact", head: true }).eq("status", "new")
  ]);
  const pageCount = new Set([...managedPages.map(page => page.slug), ...(published.data || []).map(page => page.slug), ...(drafts.data || []).map(page => page.slug)]).size;
  const cards = [["Website pages", String(pageCount), "/admin/pages"], ["Uploaded posts", posts.error ? "Unavailable" : String(posts.count || 0), "/admin/posts"], ["Page drafts", drafts.error ? "Unavailable" : String(drafts.data?.length || 0), "/admin/pages?status=draft"], ["New enquiries", enquiries.error ? "Unavailable" : String(enquiries.count || 0), "/admin/enquiries"]];
  return <main className="mx-auto max-w-6xl p-5 sm:p-10"><p className="text-xs uppercase tracking-widest text-slate-500">Website overview</p><h1 className="mt-3 text-3xl font-bold sm:text-4xl">Dashboard</h1><p className="mt-3 text-sm text-slate-500">Manage website content, navigation and enquiries for Cordova Property Management.</p>
    {drafts.error || published.error ? <div role="alert" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"><strong>Website CMS setup required</strong><p className="mt-2">Apply <code>supabase/website-admin.sql</code> after <code>supabase/cms.sql</code> and verify your administrator membership. Drafts and revisions need this migration.</p></div> : null}
    <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, count, href]) => <Link key={label} href={href} className="rounded-lg border bg-white p-6 transition hover:border-[#bd8f13]"><p className="text-sm text-slate-500">{label}</p><p className="mt-4 text-3xl font-bold">{count}</p></Link>)}</div>
    <section className="mt-8 rounded-lg border bg-white p-6 sm:p-8"><h2 className="text-xl font-bold">Start editing</h2><div className="mt-5 grid gap-4 sm:grid-cols-2">{[["Homepage", "Update hero copy, services, testimonials and images.", "/admin/pages/home"], ["All website pages", "Edit landing pages, service pages and page search details.", "/admin/pages"], ["Navigation", "Manage website menu links and submenus.", "/admin/navigation"], ["Site settings", "Update shared contact details, social links and footer content.", "/admin/settings"]].map(([label, detail, href]) => <Link key={href} href={href} className="rounded-md border p-5 hover:bg-slate-50"><h3 className="font-semibold">{label} →</h3><p className="mt-2 text-sm leading-6 text-slate-500">{detail}</p></Link>)}</div></section>
    <section className="mt-8 rounded-lg border bg-white p-6"><h2 className="text-xl font-bold">Continue working</h2>{drafts.data?.length ? drafts.data.slice(0, 8).map(draft => <Link key={draft.slug} href={`/admin/pages/${draft.slug}`} className="mt-4 flex justify-between gap-4 border-t pt-4 text-sm"><span className="font-semibold">{draft.payload.title}</span><span className="text-amber-700">Unpublished draft →</span></Link>) : <p className="mt-4 text-sm text-slate-500">No page drafts. Open a page and choose Save draft to prepare your changes.</p>}</section>
    </main>;
}
