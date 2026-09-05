// src/hooks/useCurrentRoute.ts
import { usePathname } from "next/navigation";

/** React 18-safe current-route hook for Next.js App Router. */
export function useCurrentRoute(): string {
  const pathname = usePathname();
  return pathname || "/";
}
