import type { MetadataRoute } from "next";
import { POSTS_PER_PAGE } from "@/components/blog-index";
import { pages } from "@/data/site";
import { getPublishedPosts } from "@/lib/posts";
import { getPublishedPages, getTeam } from "@/lib/cms";
import { absoluteUrl } from "@/lib/seo";

const excludedPageSlugs = new Set(["blog", "blog-list", "blog-old"]);

function validDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPublishedPosts();
  const publishedPages = await getPublishedPages();
  const teamSlugs = (await getTeam()).map(member => member.href.slice(1));
  const customEntries = publishedPages.filter(page => !["home", "blog"].includes(page.slug) && !pages.some(source => source.slug === page.slug)).map(page => ({ url: absoluteUrl(`/${page.slug}`), lastModified: validDate(page.updated_at) }));
  const pageEntries: MetadataRoute.Sitemap = pages
    .filter((page) => page.slug && !excludedPageSlugs.has(page.slug))
    .map((page) => ({
      url: absoluteUrl(`/${page.slug}`),
      lastModified: validDate(publishedPages.find(saved => saved.slug === page.slug)?.updated_at || page.modified || page.date)
    }));
  const teamEntries: MetadataRoute.Sitemap = teamSlugs.map((slug) => ({
    url: absoluteUrl(`/${slug}`)
  }));
  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: validDate(post.modified || post.date)
  }));
  const totalBlogPages = Math.ceil(posts.length / POSTS_PER_PAGE);
  const paginationEntries: MetadataRoute.Sitemap = Array.from({ length: Math.max(0, totalBlogPages - 1) }, (_, index) => ({
    url: absoluteUrl(`/blog/page/${index + 2}`)
  }));

  const entries = [
    { url: absoluteUrl("/") },
    { url: absoluteUrl("/blog") },
    ...pageEntries,
    ...customEntries,
    ...teamEntries,
    ...paginationEntries,
    ...postEntries
  ];
  return entries.filter((entry, index) => entries.findIndex(other => other.url === entry.url) === index);
}
