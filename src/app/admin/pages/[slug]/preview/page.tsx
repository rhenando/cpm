import Link from "@/components/app-link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import type { PageContent } from "@/lib/page-model";
import { pageSource } from "@/lib/page-model";
import HomePage from "@/components/home-page";
import WebsitePage from "@/components/website-page";
import { BlogIndex } from "@/components/blog-index";
import { getPublishedPosts } from "@/lib/posts";
export const dynamic = "force-dynamic";
export default async function Preview({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase } = await requireAdmin();
  const { slug } = await params;
  const { data } = await supabase.from("page_drafts").select("payload").eq("slug", slug).maybeSingle();
  const { data: published } = await supabase.from("page_overrides").select("*").eq("slug", slug).maybeSingle();
  const page = (data?.payload || published || pageSource(slug)) as PageContent | undefined;
  if (!page) notFound();
  return <><div className="flex flex-wrap justify-between gap-3 border-b bg-amber-50 p-5 text-sm text-amber-900"><span>{data ? "Private draft preview — these changes are not live." : "Preview of the current page content."} Header and footer are hidden in this preview.</span><Link href={`/admin/pages/${slug}`} className="font-bold underline">Return to editor</Link></div>{slug === "home" ? <HomePage preview={page} /> : slug === "blog" ? <BlogIndex articles={await getPublishedPosts()} preview={page} /> : <WebsitePage params={Promise.resolve({ slug: [slug] })} preview={page} />}</>;
}
