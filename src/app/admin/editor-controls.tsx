"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
export function EditorButtons() {
  const { pending } = useFormStatus();
  return <div className="sticky bottom-0 flex flex-wrap gap-3 border-t bg-white py-4"><button name="intent" value="publish" disabled={pending} className="rounded-md bg-[#191c33] px-6 py-3 font-bold text-white disabled:opacity-50">{pending ? "Saving…" : "Publish changes"}</button><button name="intent" value="draft" disabled={pending} className="rounded-md border px-6 py-3 font-bold disabled:opacity-50">Save draft</button><span className="self-center text-xs text-slate-500">Publishing updates the live website.</span></div>;
}
export function UnsavedChanges() {
  useEffect(() => {
    let dirty = false;
    const change = () => { dirty = true; };
    const submit = () => { dirty = false; };
    const beforeUnload = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    const click = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest('a');
      if (dirty && link && link.target !== '_blank' && !window.confirm('Leave this editor? Unsaved changes will be lost.')) event.preventDefault();
    };
    document.addEventListener('input', change); document.addEventListener('submit', submit); document.addEventListener('click', click, true); window.addEventListener('beforeunload', beforeUnload);
    return () => { document.removeEventListener('input', change); document.removeEventListener('submit', submit); document.removeEventListener('click', click, true); window.removeEventListener('beforeunload', beforeUnload); };
  }, []);
  return null;
}
export function CopyUrl({ url }: { url: string }) {
  const [message, setMessage] = useState("Copy URL");
  return <button type="button" className="text-sm font-semibold underline" onClick={async () => { try { await navigator.clipboard.writeText(url); setMessage("Copied"); } catch { setMessage("Select and copy the URL below"); } }}>{message}</button>;
}
