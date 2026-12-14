"use client";

import NextLink, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
import { PendingOverlay } from "@/components/form-loading-overlay";

function NavigationPending() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<PendingOverlay label="Loading page…" />, document.body) : null;
}

export default function AppLink({ children, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink {...props}>{children}<NavigationPending /></NextLink>;
}
