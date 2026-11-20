import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma, Role } from "@/lib/db/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  session: { strategy: "jwt" },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
    }),
    Credentials({
      id: "dev-login",
      name: "Tài khoản Test",
      credentials: {
        email: { label: "Email", type: "text" },
        role: { label: "Role", type: "text" },
      },
      async authorize(credentials) {
        if (process.env.NODE_ENV !== "development") return null;
        const email = (credentials?.email as string) || "teacher@example.com";
        const role = credentials?.role === "ADMIN" ? Role.ADMIN : Role.USER;
        let user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          user = await prisma.user.create({
            data: {
              email,
              name:
                role === Role.ADMIN ? "Quản trị viên Demo" : "Giáo viên Demo",
              role,
            },
          });
        }
        if (user.isBlocked) return null;
        return user;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      const id = user?.id ?? token.id ?? token.sub;
      if (!id) return null;
      const current = await prisma.user.findUnique({
        where: { id: String(id) },
        select: {
          id: true,
          role: true,
          isBlocked: true,
          name: true,
          email: true,
          image: true,
        },
      });
      if (!current) return null;
      token.id = current.id;
      token.role = current.role;
      token.isBlocked = current.isBlocked;
      token.name = current.name;
      token.email = current.email;
      token.picture = current.image;
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = (token.id as string) ?? (token.sub as string);
        session.user.role = (token.role as Role) ?? Role.USER;
        session.user.isBlocked = (token.isBlocked as boolean) ?? false;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
