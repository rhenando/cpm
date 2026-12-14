import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { layoutFields, type PageContent } from "@/lib/page-model";
import { navItems, featuredProperties } from "@/data/site";
import { defaultTeam, type TeamMember } from "@/data/team";
import type { NavItem, Property } from "@/data/types";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { defaultSiteSettings, mergeSiteSettings, type SiteSettings } from "@/data/site-settings";
export { defaultSiteSettings, mergeSiteSettings, type SiteSettings } from "@/data/site-settings";

function publicClient() {
  const { url, key } = getSupabaseConfig();
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) return defaultSiteSettings;
  const { data } = await publicClient().from("site_settings").select("settings").eq("id", "main").maybeSingle();
  return mergeSiteSettings(data?.settings as Partial<SiteSettings> | undefined);
}

export type PageOverride = PageContent;

export const getPageOverride = cache(async (slug: string): Promise<PageOverride | null> => {
  if (!isSupabaseConfigured()) return null;
  const { data } = await publicClient().from("page_overrides").select("*").eq("slug", slug).maybeSingle();
  return data as PageOverride | null;
});

export async function getLayoutContent(slug: string, preview?: PageContent) {
  const page = preview || await getPageOverride(slug);
  return Object.fromEntries((layoutFields[slug] || []).map(field => [field.id, page?.layout_fields?.[field.id] ?? field.value]));
}

export async function getNavigation(): Promise<NavItem[]> {
  if (!isSupabaseConfigured()) return navItems;
  const { data } = await publicClient().from("site_settings").select("settings").eq("id", "navigation").maybeSingle();
  return Array.isArray(data?.settings?.items) ? data.settings.items : navItems;
}

export async function getPublishedPages(): Promise<Array<PageOverride & { updated_at: string }>> {
  if (!isSupabaseConfigured()) return [];
  const { data } = await publicClient().from("page_overrides").select("*");
  return data || [];
}

export const getTeam = cache(async (): Promise<TeamMember[]> => {
  if (!isSupabaseConfigured()) return defaultTeam;
  const { data } = await publicClient().from("site_settings").select("settings").eq("id", "team").maybeSingle();
  return Array.isArray(data?.settings?.items) ? data.settings.items : defaultTeam;
});

export const getProperties = cache(async (): Promise<Property[]> => {
  if (!isSupabaseConfigured()) return featuredProperties;
  const { data } = await publicClient().from("site_settings").select("settings").eq("id", "properties").maybeSingle();
  return Array.isArray(data?.settings?.items) ? data.settings.items : featuredProperties;
});
