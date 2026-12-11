"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function StorefrontChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (path === "/admin-login" || path === "/admin" || path.startsWith("/admin/")) return null;
  return children;
}
