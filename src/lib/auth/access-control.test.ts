import { describe, it, expect } from "vitest";
import { evaluateRouteAccess } from "./access-control";
import { Role } from "@prisma/client";

describe("Route Access Control & Authorization", () => {
  describe("Public routes", () => {
    it("allows unauthenticated visitors to access public routes", () => {
      expect(evaluateRouteAccess("/", null)).toEqual({ allow: true });
      expect(evaluateRouteAccess("/dashboard", null)).toEqual({ allow: true });
      expect(evaluateRouteAccess("/explore", null)).toEqual({ allow: true });
      expect(evaluateRouteAccess("/quiz/take/456", null)).toEqual({
        allow: true,
      });
      expect(evaluateRouteAccess("/quiz/results/789", null)).toEqual({
        allow: true,
      });
      expect(evaluateRouteAccess("/login", undefined)).toEqual({ allow: true });
      expect(evaluateRouteAccess("/api/health", null)).toEqual({ allow: true });
      expect(evaluateRouteAccess("/api/auth/session", null)).toEqual({
        allow: true,
      });
    });
  });

  describe("Protected user routes", () => {
    const protectedPaths = [
      "/library",
      "/library/new",
      "/library/123",
      "/settings",
      "/import",
    ];

    it("redirects unauthenticated visitors to /login with callbackUrl", () => {
      for (const path of protectedPaths) {
        const decision = evaluateRouteAccess(path, null);
        expect(decision).toEqual({
          allow: false,
          redirect: `/login?callbackUrl=${encodeURIComponent(path)}`,
        });
      }
    });

    it("allows authenticated users with USER role", () => {
      const user = { id: "user-1", role: Role.USER, isBlocked: false };
      for (const path of protectedPaths) {
        expect(evaluateRouteAccess(path, user)).toEqual({ allow: true });
      }
    });
  });

  describe("Admin routes", () => {
    const adminPaths = ["/admin", "/admin/users", "/admin/reports"];

    it("redirects unauthenticated visitors to /login with callbackUrl", () => {
      for (const path of adminPaths) {
        const decision = evaluateRouteAccess(path, null);
        expect(decision).toEqual({
          allow: false,
          redirect: `/login?callbackUrl=${encodeURIComponent(path)}`,
        });
      }
    });

    it("redirects non-admin users to /dashboard", () => {
      const user = { id: "user-1", role: Role.USER, isBlocked: false };
      for (const path of adminPaths) {
        expect(evaluateRouteAccess(path, user)).toEqual({
          allow: false,
          redirect: "/dashboard",
        });
      }
    });

    it("allows users with ADMIN role", () => {
      const admin = { id: "admin-1", role: Role.ADMIN, isBlocked: false };
      for (const path of adminPaths) {
        expect(evaluateRouteAccess(path, admin)).toEqual({ allow: true });
      }
    });
  });

  describe("Blocked user handling", () => {
    it("redirects blocked users to login with an explicit error from any page", () => {
      const blockedUser = {
        id: "blocked-user",
        role: Role.USER,
        isBlocked: true,
      };
      expect(evaluateRouteAccess("/dashboard", blockedUser)).toEqual({
        allow: false,
        redirect: "/login?error=AccountBlocked",
      });
      expect(evaluateRouteAccess("/library", blockedUser)).toEqual({
        allow: false,
        redirect: "/login?error=AccountBlocked",
      });
      expect(evaluateRouteAccess("/", blockedUser)).toEqual({
        allow: false,
        redirect: "/login?error=AccountBlocked",
      });
    });

    it("allows blocked users to stay on /login to prevent redirect loops", () => {
      const blockedUser = {
        id: "blocked-user",
        role: Role.USER,
        isBlocked: true,
      };
      expect(evaluateRouteAccess("/login", blockedUser)).toEqual({
        allow: true,
      });
    });
  });
});
