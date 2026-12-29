import NextAuth from "next-auth";
import { createCredentialsProvider } from "@/auth";
import { prisma } from "@/lib/prisma";

const secure = process.env.NODE_ENV === "production";
const sharedCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure,
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  basePath: "/api/admin-auth",
  trustHost: process.env.AUTH_TRUST_HOST === "true",
  secret: process.env.AUTH_SECRET,
  pages: { signIn: "/admin/login", error: "/admin/login" },
  session: { strategy: "jwt" },
  cookies: {
    sessionToken: { name: "authjs.admin-session-token", options: sharedCookieOptions },
    callbackUrl: { name: "authjs.admin-callback-url", options: sharedCookieOptions },
    csrfToken: { name: "authjs.admin-csrf-token", options: sharedCookieOptions },
  },
  providers: [createCredentialsProvider("ADMIN")],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (!token.sub || !session.user) return session;
      const user = await prisma.user.findUnique({ where: { id: token.sub }, select: { id: true, role: true } });
      if (!user) return session;
      session.user.id = user.id;
      session.user.role = user.role;
      return session;
    },
  },
});
