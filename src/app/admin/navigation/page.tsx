import { FormLoadingOverlay } from "@/components/form-loading-overlay";
import { requireAdmin } from "@/lib/admin";
import { navItems } from "@/data/site";
import type { NavItem } from "@/data/types";
import { saveNavigation } from "../cms-actions";
export default async function NavigationPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("site_settings").select("settings").eq("id", "navigation").maybeSingle();
  const items: NavItem[] = data?.settings?.items || navItems;
  const rows = items.flatMap(item => [{ label: item.label, href: item.href, parent: "top" }, ...(item.children || []).map(child => ({ label: child.label, href: child.href, parent: "child" }))]);
  const query = await searchParams;
  return <main className="mx-auto max-w-6xl p-5 sm:p-10"><h1 className="text-3xl font-bold">Navigation</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Set the website menu in display order. A submenu item belongs to the top-level item above it. Leave a label blank to remove that row. Links can use a page path such as /contact or a full website URL.</p>{query.error || error ? <p role="alert" className="mt-5 bg-red-50 p-4 text-red-800">Menu could not be loaded or saved. Check your links, submenu structure and database access.</p> : null}{query.success ? <p role="status" className="mt-5 bg-emerald-50 p-4 text-emerald-800">Menu published.</p> : null}<form action={saveNavigation} className="mt-6 grid gap-3 rounded-lg border bg-white p-5"><FormLoadingOverlay label="Publishing navigation..." />{Array.from({ length: 20 }, (_, index) => <div key={index} className="grid gap-3 border-b pb-3 sm:grid-cols-[2rem_1fr_1fr_150px]"><span className="self-center text-xs text-slate-400">{index + 1}</span><input aria-label={`Item ${index + 1} label`} name={`label-${index}`} defaultValue={rows[index]?.label} placeholder="Menu label" maxLength={80} className="min-w-0 rounded border p-3 text-sm" /><input aria-label={`Item ${index + 1} URL`} name={`href-${index}`} defaultValue={rows[index]?.href} placeholder="/page-address" className="min-w-0 rounded border p-3 text-sm" /><select aria-label={`Item ${index + 1} level`} name={`parent-${index}`} defaultValue={rows[index]?.parent || "top"} className="rounded border p-3 text-sm"><option value="top">Top level</option><option value="child">Submenu</option></select></div>)}<button className="mt-4 rounded bg-[#191c33] px-5 py-3 font-bold text-white">Publish menu</button></form></main>;
}
