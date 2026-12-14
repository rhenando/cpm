"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { defaultSiteSettings, type SiteSettings } from "@/lib/cms";
import { layoutFields, pageSource, publicPagePath, safeContentUrl, validPageSlug, type PageContent } from "@/lib/page-model";
import { getDocBySlug } from "@/data/site";
import { defaultTeam } from "@/data/team";

function value(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

export async function saveSiteSettings(formData: FormData) {
  const { supabase } = await requireAdmin();
  const settings = Object.fromEntries(
    Object.keys(defaultSiteSettings).map((key) => [key, value(formData, key)])
  ) as SiteSettings;
  if (!settings.siteName || !settings.phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email) || !settings.headerLogo || !settings.footerLogo ||
    !safeContentUrl(settings.headerLogo, true) || !safeContentUrl(settings.footerLogo, true) || !settings.footerButtonHref || !safeContentUrl(settings.footerButtonHref) ||
    [settings.linkedin, settings.facebook, settings.instagram, settings.youtube].some(url => url && !/^https:\/\//i.test(url))) redirect("/admin/settings?error=invalid-settings");
  const { error } = await supabase.from("site_settings").upsert({ id: "main", settings, updated_at: new Date().toISOString() });
  if (error) redirect("/admin/settings?error=save-failed");
  revalidatePath("/", "layout");
  redirect("/admin/settings?success=saved");
}

export async function savePage(formData: FormData) {
  const { supabase } = await requireAdmin();
  const slug = value(formData, "slug");
  const destination = `/admin/pages/${encodeURIComponent(slug)}`;
  if ((!pageSource(slug) && !validPageSlug(slug)) || getDocBySlug(slug)?.type === "post") redirect("/admin/pages?error=invalid-page");
  const layout_fields = Object.fromEntries((layoutFields[slug] || []).map(field => [field.id, value(formData, field.id)]));
  const page: PageContent = {
    slug,
    title: value(formData, "title"),
    description: value(formData, "description"),
    content: value(formData, "content"),
    image: value(formData, "image"),
    layout_fields
  };
  if (!page.title || page.title.length > 200 || !safeContentUrl(page.image, true) ||
    (layoutFields[slug] || []).some(field => field.kind !== "text" && !safeContentUrl(layout_fields[field.id], field.kind === "image"))) redirect(`${destination}?error=invalid-content`);
  if (formData.get("intent") === "draft") {
    const { error } = await supabase.from("page_drafts").upsert({ slug, payload: page, updated_at: new Date().toISOString() });
    if (error) redirect(`${destination}?error=save-failed`);
    redirect(`${destination}?success=draft`);
  }
  const { error } = await supabase.rpc("publish_website_page", { page });
  if (error) redirect(`${destination}?error=save-failed`);
  revalidatePath(publicPagePath(slug));
  if (slug === "blog") revalidatePath("/blog", "layout");
  revalidatePath("/sitemap.xml");
  redirect(`${destination}?success=published`);
}

export async function createPage(formData: FormData) {
  const { supabase } = await requireAdmin();
  const slug = value(formData, "slug");
  const title = value(formData, "title");
  if (!validPageSlug(slug) || getDocBySlug(slug) || pageSource(slug) || !title || title.length > 200) redirect("/admin/pages/new?error=invalid-page");
  const { data: published, error: lookupError } = await supabase.from("page_overrides").select("slug").eq("slug", slug).maybeSingle();
  if (lookupError || published) redirect("/admin/pages/new?error=exists");
  const { error } = await supabase.from("page_drafts").insert({ slug, payload: { slug, title, description: "", content: "", image: "", layout_fields: {} } });
  if (error) redirect("/admin/pages/new?error=create-failed");
  redirect(`/admin/pages/${slug}`);
}

export async function restoreRevision(formData: FormData) {
  const { supabase } = await requireAdmin();
  const slug = value(formData, "slug");
  const { data, error } = await supabase.from("page_revisions").select("payload").eq("id", value(formData, "revision")).eq("slug", slug).single();
  if (error || !data) redirect(`/admin/pages/${encodeURIComponent(slug)}?error=restore-failed`);
  const { error: saveError } = await supabase.from("page_drafts").upsert({ slug, payload: data.payload, updated_at: new Date().toISOString() });
  redirect(`/admin/pages/${encodeURIComponent(slug)}?${saveError ? "error=restore-failed" : "success=restored"}`);
}

export async function resetPage(formData: FormData) {
  const { supabase } = await requireAdmin();
  const slug = value(formData, "slug");
  if (value(formData, "confirm") !== slug) redirect(`/admin/pages/${encodeURIComponent(slug)}?error=confirmation`);
  const { data: current, error: lookupError } = await supabase.from("page_overrides").select("*").eq("slug", slug).maybeSingle();
  if (lookupError) redirect(`/admin/pages/${encodeURIComponent(slug)}?error=save-failed`);
  if (current) {
    const { error } = await supabase.from("page_revisions").insert({ slug, payload: current });
    if (error) redirect(`/admin/pages/${encodeURIComponent(slug)}?error=save-failed`);
  }
  const { error: draftError } = await supabase.from("page_drafts").delete().eq("slug", slug);
  if (draftError) redirect(`/admin/pages/${encodeURIComponent(slug)}?error=save-failed`);
  const { error } = await supabase.from("page_overrides").delete().eq("slug", slug);
  if (error) redirect(`/admin/pages/${encodeURIComponent(slug)}?error=save-failed`);
  revalidatePath("/", "layout");
  redirect("/admin/pages?success=removed");
}

export async function saveNavigation(formData: FormData) {
  const { supabase } = await requireAdmin();
  const rows = Array.from({ length: 20 }, (_, index) => ({ label: value(formData, `label-${index}`), href: value(formData, `href-${index}`), parent: value(formData, `parent-${index}`) })).filter(row => row.label);
  if (!rows.length || rows.some(row => !safeContentUrl(row.href) || row.label.length > 80)) redirect("/admin/navigation?error=invalid");
  const items: Array<{ label: string; href: string; children?: Array<{ label: string; href: string }> }> = [];
  for (const row of rows) {
    if (row.parent === "child") {
      if (!items.length || !row.href) redirect("/admin/navigation?error=invalid");
      (items[items.length - 1].children ||= []).push({ label: row.label, href: row.href });
    } else items.push({ label: row.label, href: row.href });
  }
  if (items.some(item => !item.href && !item.children?.length)) redirect("/admin/navigation?error=invalid");
  const { error } = await supabase.from("site_settings").upsert({ id: "navigation", settings: { items }, updated_at: new Date().toISOString() });
  if (error) redirect("/admin/navigation?error=save-failed");
  revalidatePath("/", "layout");
  redirect("/admin/navigation?success=saved");
}

export async function uploadMedia(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const file = formData.get("file");
  const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
  if (!(file instanceof File) || !extensions[file.type] || !file.size || file.size > 5 * 1024 * 1024) redirect("/admin/media?error=invalid-file");
  const path = `${user.id}/media/${crypto.randomUUID()}.${extensions[file.type]}`;
  const { error } = await supabase.storage.from("blog-assets").upload(path, file, { contentType: file.type, upsert: false });
  if (error) redirect("/admin/media?error=upload-failed");
  redirect("/admin/media?success=uploaded");
}

export async function saveCollection(formData: FormData) {
  const { supabase } = await requireAdmin();
  const kind = value(formData, "kind");
  if (kind !== "team" && kind !== "properties") redirect("/admin");
  const fail = `/admin/collections/${kind}?error=invalid`;
  let raw: unknown;
  try { raw = JSON.parse(value(formData, "items")); } catch { redirect(fail); }
  if (!Array.isArray(raw) || raw.length > 50 || (kind === "team" && !raw.length)) redirect(fail);
  const items: Record<string, string | string[]>[] = [];
  const addresses = new Set<string>();
  for (const row of raw) {
    if (!row || typeof row !== "object") redirect(fail);
    const keys = kind === "team" ? ["name", "role", "image", "href", "summary"] : ["title", "slug", "location", "image", "imageAlt", "summary"];
    const item: Record<string, string | string[]> = {};
    for (const key of keys) {
      if (typeof row[key] !== "string" || row[key].length > 5000 || (key !== "summary" && !row[key].trim())) redirect(fail);
      item[key] = row[key].trim();
    }
    const arrayKey = kind === "team" ? "strengths" : "specs";
    if (!Array.isArray(row[arrayKey]) || row[arrayKey].length > 30 || row[arrayKey].some((text: unknown) => typeof text !== "string" || text.length > 500)) redirect(fail);
    item[arrayKey] = row[arrayKey].map((text: string) => text.trim()).filter(Boolean);
    if (!safeContentUrl(item.image as string, true)) redirect(fail);
    const slug = kind === "team" ? (item.href as string).replace(/^\//, "") : item.slug as string;
    if (!validPageSlug(slug) || addresses.has(slug) || (kind === "team" && item.href !== `/${slug}`)) redirect(fail);
    if (kind === "team" && getDocBySlug(slug) && !defaultTeam.some(member => member.href === `/${slug}`)) redirect(fail);
    addresses.add(slug);
    if (kind === "properties" && !pageSource(slug)) {
      const { data } = await supabase.from("page_overrides").select("slug").eq("slug", slug).maybeSingle();
      if (!data) redirect(fail);
    }
    items.push(item);
  }
  const { error } = await supabase.from("site_settings").upsert({ id: kind, settings: { items }, updated_at: new Date().toISOString() });
  if (error) redirect(fail);
  revalidatePath("/", "layout");
  redirect(`/admin/collections/${kind}?success=saved`);
}

export async function updateEnquiry(formData: FormData) {
  const { supabase } = await requireAdmin();
  const status = value(formData, "status");
  if (!["new", "contacted", "closed", "spam"].includes(status)) redirect("/admin/enquiries?error=invalid");
  const { error } = await supabase.from("contact_submissions").update({ status }).eq("id", value(formData, "id"));
  if (error) redirect("/admin/enquiries?error=save-failed");
  revalidatePath("/admin/enquiries");
  redirect("/admin/enquiries?success=saved");
}
