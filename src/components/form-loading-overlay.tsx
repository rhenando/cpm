"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { LoadingPanel } from "@/components/loading-overlay";

// A native modal also blocks keyboard interaction and appears above confirmation dialogs.
export function PendingOverlay({ label }: { label: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, []);

  return (
    <dialog ref={dialogRef} aria-label={label} aria-busy="true" tabIndex={-1} onCancel={event => event.preventDefault()} className="fixed m-auto max-w-[calc(100vw-2rem)] overflow-visible rounded-xl border-0 bg-transparent p-0 backdrop:bg-[#191c33]/25 backdrop:backdrop-blur-[2px]">
      <LoadingPanel label={label} />
    </dialog>
  );
}

export function FormLoadingOverlay({ label = "Saving changes…" }: { label?: string }) {
  const { pending } = useFormStatus();
  return pending ? <PendingOverlay label={label} /> : null;
}
