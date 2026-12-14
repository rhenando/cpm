"use client";

import { FormLoadingOverlay } from "@/components/form-loading-overlay";
import Link from "@/components/app-link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import { logout } from "@/app/admin/actions";

export function AdminAccountMenu({ email }: { email?: string }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="admin-account-panel"
        onClick={() => setOpen(value => !value)}
        className={`flex min-h-11 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#191c33] ${open ? "bg-slate-100" : ""}`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#191c33]/10 bg-[#191c33] text-white"><UserRound size={17} strokeWidth={1.75} aria-hidden /></span>
        <span>Administrator</span>
        <ChevronDown size={14} aria-hidden className={`ml-1 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div id="admin-account-panel" className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 bg-white py-1 shadow-[0_8px_30px_rgba(15,23,42,0.12)]">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Administrator</p>
            <p className="mt-1 break-all text-xs leading-5 text-slate-500">{email || "Signed in"}</p>
            <p className="mt-2 text-xs text-slate-400">Cordova Property Management</p>
          </div>
          <Link href="/admin/settings" onClick={() => setOpen(false)} className="mx-1 mt-1 flex items-center gap-2.5 rounded px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50"><Settings size={16} aria-hidden />Site settings</Link>
          <form action={logout} className="mx-1"><FormLoadingOverlay label="Signing out..." />
            <button className="flex w-full items-center gap-2.5 rounded px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50"><LogOut size={16} aria-hidden />Sign out</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
