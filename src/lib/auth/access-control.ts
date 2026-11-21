import { Role } from "@prisma/client";

export interface AuthUser {
  id?: string;
  role?: Role | "USER" | "ADMIN";
  isBlocked?: boolean;
}

export type AccessDecision =
  { allow: true } | { allow: false; redirect: string };

export function evaluateRouteAccess(
  pathname: string,
  user: AuthUser | null | undefined,
): AccessDecision {
  const isLoggedIn = !!user;

  // 1. Blocked user check
  if (isLoggedIn && user?.isBlocked) {
    if (pathname !== "/login" && !pathname.startsWith("/api/auth/")) {
      return { allow: false, redirect: "/login?error=AccountBlocked" };
    }
    return { allow: true };
  }

  // 2. Admin routes check
  if (pathname.startsWith("/admin")) {
    if (!isLoggedIn) {
      return {
        allow: false,
        redirect: `/login?callbackUrl=${encodeURIComponent(pathname)}`,
      };
    }
    if (user?.role !== "ADMIN") {
      return { allow: false, redirect: "/dashboard" };
    }
    return { allow: true };
  }

  // 3. Publicly accessible test taking & community explorer routes
  if (
    pathname.startsWith("/quiz/take") ||
    pathname.startsWith("/quiz/results") ||
    pathname.startsWith("/explore")
  ) {
    return { allow: true };
  }

  // 4. Protected user routes (dashboard is open to guests with login prompts on actions)
  const isProtectedRoute =
    pathname.startsWith("/library") ||
    pathname.startsWith("/import") ||
    pathname.startsWith("/quiz") ||
    pathname.startsWith("/settings") ||
    pathname.endsWith("/edit");

  if (isProtectedRoute) {
    if (!isLoggedIn) {
      return {
        allow: false,
        redirect: `/login?callbackUrl=${encodeURIComponent(pathname)}`,
      };
    }
    return { allow: true };
  }

  // 4. Public routes (e.g. /, /login, /api/health, /api/auth/*)
  return { allow: true };
}
