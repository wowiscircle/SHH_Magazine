import type { ReactNode } from "react";

// Never pre-render admin pages, including the unauthenticated login form.
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
