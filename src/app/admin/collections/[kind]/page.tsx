import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { defaultTeam } from "@/data/team";
import { featuredProperties } from "@/data/site";
import { CollectionEditor } from "../../collection-editor";
export default async function CollectionPage({ params, searchParams }: { params: Promise<{ kind: string }>; searchParams: Promise<{ error?: string; success?: string }> }) {
  const { supabase } = await requireAdmin();
  const { kind } = await params;
  if (kind !== "team" && kind !== "properties") notFound();
  const { data, error } = await supabase.from("site_settings").select("settings").eq("id", kind).maybeSingle();
  const query = await searchParams;
  return <main className="mx-auto max-w-5xl p-5 sm:p-10"><h1 className="text-3xl font-bold">{kind === "team" ? "Team members" : "Property listings"}</h1><p className="mt-3 text-sm leading-6 text-slate-500">{kind === "team" ? "Manage the team directory, profile names, roles, photos and summaries. Edit longer biographies under Pages." : "Manage the property cards on the rentals page. Property addresses must match an existing published page."}</p>{query.error || error ? <p role="alert" className="mt-5 bg-red-50 p-4 text-sm text-red-800">Could not save. Check all required fields, unique addresses, valid image URLs and database permissions.</p> : null}{query.success ? <p role="status" className="mt-5 bg-emerald-50 p-4 text-emerald-800">Changes published.</p> : null}<CollectionEditor kind={kind} initial={data?.settings?.items || (kind === "team" ? defaultTeam : featuredProperties)} /></main>;
}
