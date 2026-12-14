import { LoaderCircle } from "lucide-react";

export function LoadingPanel({ label = "Loading page…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true" className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-8 py-7 text-center font-sans shadow-xl">
      <LoaderCircle size={30} strokeWidth={2} aria-hidden className="animate-spin text-[#bd8f13] motion-reduce:animate-none" />
      <p className="mt-4 text-sm font-semibold text-[#191c33]">{label}</p>
      <p className="mt-2 text-xs text-slate-500">Cordova Property Management</p>
    </div>
  );
}

export function LoadingOverlay({ label }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#191c33]/20 p-5 backdrop-blur-[2px]" aria-busy="true">
      <LoadingPanel label={label} />
    </div>
  );
}
