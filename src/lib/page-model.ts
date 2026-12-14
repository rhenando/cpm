import catalog from "@/data/page-fields.json";
import { pages } from "@/data/site";
import type { StaticDoc } from "@/data/types";
import { defaultTeam } from "@/data/team";

export type LayoutField = { id: string; label: string; kind: string; value: string };
export const layoutFields: Record<string, LayoutField[]> = catalog;
export type PageContent = { slug: string; title: string; description: string; content: string; image: string; layout_fields: Record<string, string> };
export const reservedSlugs = new Set(["admin", "api", "auth", "new", "home", "blog", "blog-old", "blog-list", "sitemap.xml", "robots.txt", "llms.txt", "manifest.webmanifest", "images", "_next"]);
export function validPageSlug(slug: string) {
  return slug.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && !reservedSlugs.has(slug);
}
export function safeContentUrl(value: string, image = false) {
  if (!value) return true;
  if (!image && /^#[A-Za-z][A-Za-z0-9_-]*$/.test(value)) return true;
  if (/^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) return true;
  try { const url = new URL(value); return (image ? ["https:"] : ["https:", "http:", "mailto:", "tel:"]).includes(url.protocol); } catch { return false; }
}
export const managedPages = [
  { slug: "home", title: "Property Management Dubai", description: "Expert property management in Dubai for landlords, tenants and premium homes, including leasing, inspections, maintenance and tenant care.", content: "", image: "/images/optimized/dubai-property-hero.webp" },
  ...pages.filter(p => p.slug && !["blog", "blog-old", "blog-list"].includes(p.slug)),
  ...defaultTeam.filter(member => !pages.some(p => `/${p.slug}` === member.href)).map(member => ({ slug: member.href.slice(1), title: member.name, description: member.summary, content: member.summary, image: member.image })),
  { slug: "blog", title: "Dubai Real Estate News and Insights", description: "Practical Dubai property management guidance, landlord resources, maintenance advice and real estate insights from Cordova.", content: "", image: "" }
];
export function pageSource(slug: string): PageContent | undefined {
  const page = managedPages.find(p => p.slug === slug);
  return page ? { slug, title: page.title, description: page.description, content: page.content, image: page.image, layout_fields: {} } : undefined;
}
export function asDocument(page: PageContent): StaticDoc {
  return { ...page, id: page.slug, type: "page", excerpt: page.description, sourceUrl: "", date: "", modified: "" };
}
export function publicPagePath(slug: string) { return slug === "home" ? "/" : `/${slug}`; }
