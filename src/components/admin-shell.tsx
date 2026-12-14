"use client";
import Link from "@/components/app-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LayoutDashboard, FileText, Newspaper, ImageIcon, Menu, Settings, Inbox, ExternalLink } from "lucide-react";
import { AdminAccountMenu } from "@/components/admin-account-menu";
const links = [["/admin", "Dashboard", LayoutDashboard], ["/admin/pages", "Pages", FileText], ["/admin/posts", "Posts", Newspaper], ["/admin/collections/team", "Team", FileText], ["/admin/collections/properties", "Properties", FileText], ["/admin/media", "Media library", ImageIcon], ["/admin/navigation", "Navigation", Menu], ["/admin/enquiries", "Enquiries", Inbox], ["/admin/settings", "Site settings", Settings]] as const;
export function AdminShell({ children, userEmail }: { children: React.ReactNode; userEmail?: string }) {
  const pathname = usePathname();
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => { contentRef.current?.scrollTo({ top: 0 }); }, [pathname]);
  if (pathname === "/admin/login") return children;
  return <div className="admin-workspace fixed inset-0 flex h-dvh flex-col overflow-hidden bg-[#f3f4f6] text-[#191c33] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
    <aside className="flex shrink-0 flex-col overflow-hidden bg-[#191c33] p-4 text-white lg:min-h-0 lg:p-5">
      <Link href="/admin" className="block shrink-0 border-b border-white/15 pb-3 text-lg font-bold leading-snug lg:pb-5 lg:text-xl">Cordova Property Management<span className="mt-1 block text-xs font-normal tracking-widest text-white/60">WEBSITE ADMIN</span></Link>
      <nav aria-label="Administration" className="mt-3 flex gap-2 overflow-x-auto lg:mt-5 lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overscroll-contain">{links.map(([href, label, Icon]) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href) || (href === "/admin/posts" && /\/admin\/(edit|preview)\//.test(pathname));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm ${active ? "bg-white/15 font-bold text-white" : "text-white/70 hover:bg-white/10"}`}><Icon size={18} aria-hidden />{label}</Link>;
      })}</nav>
      <a href="/" target="_blank" rel="noreferrer" className="mt-5 hidden shrink-0 items-center gap-3 border-t border-white/15 px-3 pt-5 text-sm lg:flex"><ExternalLink size={17} aria-hidden />Visit website</a>
    </aside>
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      <header className="relative z-30 flex h-16 shrink-0 items-center justify-end border-b border-slate-200 bg-white px-4 font-sans sm:px-6">
        <AdminAccountMenu key={pathname} email={userEmail} />
      </header>
      <div ref={contentRef} role="region" aria-label="Admin page content" tabIndex={0} className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#bd8f13]">{children}</div>
    </div>
  </div>;
}
