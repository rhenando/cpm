import { getPageOverride } from "@/lib/cms";
import { BlogIndex } from "@/components/blog-index";
import { getPublishedPosts } from "@/lib/posts";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const page = await getPageOverride("blog");
  return pageMetadata({ title: page?.title || "Dubai Real Estate News and Insights", description: page?.description || "Practical Dubai property management guidance, landlord resources, maintenance advice and real estate insights from Cordova.", path: "/blog", image: page?.image || undefined });
}

export const revalidate = 3600;

export default async function BlogPage() {
  const articles = await getPublishedPosts();
  return <BlogIndex articles={articles} />;
}
