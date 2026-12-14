import { FormLoadingOverlay } from "@/components/form-loading-overlay";
import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/admin";
import { mergeSiteSettings, type SiteSettings } from "@/lib/cms";
import { saveSiteSettings } from "../cms-actions";

export const dynamic = "force-dynamic";

const fields: Array<{ key: keyof SiteSettings; label: string; type?: string }> = [
  { key: "siteName", label: "Website / company name" },
  { key: "headerLogo", label: "Header logo URL or local path" },
  { key: "footerLogo", label: "Footer logo URL or local path" },
  { key: "footerCopyright", label: "Copyright text" },
  { key: "footerButtonLabel", label: "Footer button label" },
  { key: "footerButtonHref", label: "Footer button link" },
  { key: "address", label: "Office address" },
  { key: "phone", label: "Primary phone", type: "tel" },
  { key: "secondaryPhone", label: "Secondary phone", type: "tel" },
  { key: "tertiaryPhone", label: "Third phone", type: "tel" },
  { key: "email", label: "Contact email", type: "email" },
  { key: "footerHeading", label: "Footer call-to-action heading" },
  { key: "footerDescription", label: "Footer company description" },
  { key: "blogCtaHeading", label: "Blog call-to-action heading" },
  { key: "blogCtaDescription", label: "Blog call-to-action description" },
  { key: "blogCtaButtonLabel", label: "Blog call-to-action button" },
  { key: "linkedin", label: "LinkedIn URL", type: "url" },
  { key: "facebook", label: "Facebook URL", type: "url" },
  { key: "youtube", label: "YouTube URL", type: "url" },
  { key: "instagram", label: "Instagram URL", type: "url" }
];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("site_settings").select("settings").eq("id", "main").maybeSingle();
  const settings = mergeSiteSettings(data?.settings as Partial<SiteSettings> | undefined);
  const query = await searchParams;

  return (
    <main className="min-h-[calc(100svh-7rem)] bg-[#f1f0f3] py-12">
      <div className="container max-w-4xl">
        <AdminNav />
        <p className="eyebrow">Website administration</p>
        <h1 className="mt-4 text-4xl font-extrabold text-[#191c33]">Site settings</h1>
        <p className="mt-3 text-[#242424]/70">These details are shared by the website header and footer.</p>
        <form action={saveSiteSettings} className="mt-8 grid gap-5 bg-white p-6 shadow-xl sm:grid-cols-2 sm:p-10"><FormLoadingOverlay label="Saving changes..." />
          {query.error ? <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:col-span-2">Settings could not be saved. Check required fields, image paths, HTTPS social links and database access.</p> : null}
          {query.success ? <p className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 sm:col-span-2">Settings saved.</p> : null}
          {fields.map((field) => (
            <label key={field.key} className={`grid gap-2 text-xs font-bold uppercase tracking-wider text-[#191c33] ${field.key === "footerDescription" || field.key === "blogCtaDescription" ? "sm:col-span-2" : ""}`}>
              {field.label}
              {field.key === "footerDescription" || field.key === "blogCtaDescription" ? (
                <textarea name={field.key} defaultValue={settings[field.key]} rows={4} className="border border-[#d3d3d3] p-3 text-base font-normal normal-case tracking-normal" />
              ) : (
                <input name={field.key} type={field.type || "text"} defaultValue={settings[field.key]} required={["siteName", "headerLogo", "footerLogo", "footerButtonHref", "footerButtonLabel", "phone", "email"].includes(field.key)} className="min-h-12 border border-[#d3d3d3] px-3 text-base font-normal normal-case tracking-normal" />
              )}
            </label>
          ))}
          <button className="brand-button-primary min-h-12 rounded-[10px] border-2 px-6 text-sm font-black uppercase tracking-wider sm:col-span-2">Save site settings</button>
        </form>
      </div>
    </main>
  );
}
