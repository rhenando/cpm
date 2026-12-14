import { FormLoadingOverlay } from "@/components/form-loading-overlay";
import Link from "@/components/app-link";
import { requireAdmin } from "@/lib/admin";
import { createPage } from "../../cms-actions";
export default async function NewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const query = await searchParams;
  return <main className="mx-auto max-w-3xl p-5 sm:p-10"><Link href="/admin/pages" className="text-sm text-slate-500">← All pages</Link><h1 className="my-6 text-3xl font-bold">Add page</h1><form action={createPage} className="grid gap-6 rounded-lg border bg-white p-6"><FormLoadingOverlay label="Creating page..." />{query.error ? <p role="alert" className="bg-red-50 p-3 text-sm text-red-800">Page could not be created. Use a unique address and check that CMS storage is configured.</p> : null}<label className="grid gap-2 text-sm font-semibold">Page title<input name="title" required maxLength={200} className="rounded border p-3" /></label><label className="grid gap-2 text-sm font-semibold">Page address<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} placeholder="landlord-resources" className="rounded border p-3" /><span className="font-normal text-slate-500">Use lowercase letters, numbers and hyphens. The address is fixed after creation.</span></label><button className="rounded bg-[#191c33] px-5 py-3 font-bold text-white">Create draft</button></form></main>;
}
