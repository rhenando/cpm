import { FormLoadingOverlay } from "@/components/form-loading-overlay";
import Image from "next/image";
import Link from "@/components/app-link";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/admin";
import { uploadMedia } from "../cms-actions";
import { CopyUrl } from "../editor-controls";
export const dynamic = "force-dynamic";
export default async function MediaPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string; page?: string }> }) {
  const { supabase, user } = await requireAdmin();
  const query = await searchParams;
  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const folder = `${user.id}/media`;
  const { data, error } = await supabase.storage.from("blog-assets").list(folder, { limit: 49, offset: (page - 1) * 48, sortBy: { column: "created_at", order: "desc" } });
  const files = (data || []).slice(0, 48).filter(file => file.id).map(file => ({ name: file.name, url: supabase.storage.from("blog-assets").getPublicUrl(`${folder}/${file.name}`).data.publicUrl }));
  const { data: posts } = await supabase.from("posts").select("title,image_url,pdf_url").order("created_at", { ascending: false }).range((page - 1) * 48, page * 48 - 1);
  const blogAssets = (posts || []).flatMap(post => [{ name: `${post.title} — image`, url: post.image_url }, { name: `${post.title}.pdf`, url: post.pdf_url }]).filter(file => file.url);
  const local = await readdir(path.join(process.cwd(), "public/images"), { recursive: true }).catch(() => [] as string[]);
  const bundled = local.filter(name => /\.(webp|png|jpe?g)$/i.test(name)).map(name => ({ name: name.replaceAll("\\", "/"), url: `/images/${name.replaceAll("\\", "/")}` }));
  const renderFiles = (assets: typeof files) => <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{assets.map(file => <article key={file.url} className="min-w-0 overflow-hidden rounded-lg border bg-white">{/\.pdf$/i.test(file.name) ? <div className="flex h-40 items-center justify-center bg-slate-100 text-3xl text-slate-400">PDF</div> : <Image src={file.url} alt="" width={400} height={240} unoptimized className="h-40 w-full bg-slate-100 object-contain" />}<div className="grid gap-3 p-4"><p className="truncate text-sm" title={file.name}>{file.name}</p><div className="flex justify-between gap-3"><CopyUrl url={file.url} /><a href={file.url} target="_blank" rel="noreferrer" className="text-sm">Open ↗</a></div><input readOnly aria-label={`URL for ${file.name}`} value={file.url} className="w-full rounded border bg-slate-50 p-2 text-xs" /></div></article>)}</div>;
  return <main className="mx-auto max-w-6xl p-5 sm:p-10"><h1 className="text-3xl font-bold">Media library</h1><p className="mt-3 text-sm text-slate-500">Upload images and documents, then copy their URLs into pages or navigation.</p>{query.error || error ? <p role="alert" className="mt-5 bg-red-50 p-4 text-red-800">Media could not be loaded or uploaded. Use JPG, PNG, WebP or PDF up to 5 MB and check storage permissions.</p> : null}{query.success ? <p role="status" className="mt-5 bg-emerald-50 p-4 text-emerald-800">File uploaded.</p> : null}<form action={uploadMedia} className="mt-6 flex flex-wrap gap-4 rounded-lg border bg-white p-5"><FormLoadingOverlay label="Uploading file..." /><label className="grid gap-2 text-sm font-semibold">Add file<input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required className="max-w-full text-sm" /></label><button className="rounded bg-[#191c33] px-5 py-3 text-sm font-bold text-white">Upload</button></form><h2 className="mt-8 text-xl font-bold">Uploaded media</h2>{files.length ? renderFiles(files) : <p className="mt-5 text-sm text-slate-500">No files uploaded to the media library on this page.</p>}<div className="my-5 flex justify-between text-sm">{page > 1 ? <Link href={`/admin/media?page=${page - 1}`}>← Previous</Link> : <span />}{((data?.length || 0) > 48 || posts?.length === 48) ? <Link href={`/admin/media?page=${page + 1}`}>Next →</Link> : null}</div>{blogAssets.length ? <details className="mt-8"><summary className="cursor-pointer text-xl font-bold">Blog assets (up to 48 posts per page)</summary>{renderFiles(blogAssets)}</details> : null}<details className="mt-8"><summary className="cursor-pointer text-xl font-bold">Website images ({bundled.length})</summary>{renderFiles(bundled)}</details></main>;
}
