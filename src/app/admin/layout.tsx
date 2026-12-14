import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: { absolute: "Cordova Property Management Administration" },
  description: "Authorized Cordova Property Management team access.",
  robots: { index: false, follow: false, nocache: true }
};

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let userEmail: string | undefined;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.email && user.email.toLowerCase() === process.env.SUPABASE_ADMIN_EMAIL?.trim().toLowerCase()) userEmail = user.email;
  }
  return <AdminShell userEmail={userEmail}>{children}</AdminShell>;
}
