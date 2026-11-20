import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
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
      allowDangerousEmailAccountLinking: true,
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
              emailVerified: new Date(),
            },
          });
        }
        if (user.isBlocked) return null;
        return user;
      },
    }),
    Credentials({
      id: "credentials",
      name: "Email và Mật khẩu",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mật khẩu", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const email = (credentials.email as string).trim().toLowerCase();
        const password = credentials.password as string;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.password) return null;

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) return null;

        if (user.isBlocked) {
          throw new Error("AccountBlocked");
        }

        if (!user.emailVerified && user.role !== Role.ADMIN) {
          throw new Error("EmailNotVerified");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.username || user.name || "Người dùng",
          username: user.username,
          role: user.role,
          image: user.image,
        };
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
          username: true,
          name: true,
          email: true,
          image: true,
        },
      });
      if (!current) return null;
      token.id = current.id;
      token.role = current.role;
      token.isBlocked = current.isBlocked;
      token.username = current.username;
      token.name = current.username || current.name || "Người dùng";
      token.email = current.email;
      token.picture = current.image;
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = (token.id as string) ?? (token.sub as string);
        session.user.role = (token.role as Role) ?? Role.USER;
        session.user.isBlocked = (token.isBlocked as boolean) ?? false;
        session.user.username = (token.username as string) ?? null;
        session.user.name =
          (token.username as string) || (token.name as string) || "Người dùng";
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
