import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import NextAuth, { CredentialsSignin } from "next-auth";
import { verifyPassword } from "@/lib/auth/password";
import { loginSchema } from "@/lib/auth/validation";
import {
  clearFailedLogins,
  isLoginRateLimited,
  recordFailedLogin,
} from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/prisma";

class LoginRateLimitExceeded extends CredentialsSignin {
  code = "rate_limited";
}

const dummyPasswordHash =
  "$2b$12$rjkSoOCJxDKRIw.W1Jmlb.TxJE0RAEahbid57Hbpb3J./8jqhHKu.";

export function createCredentialsProvider(requiredRole?: "ADMIN" | "STUDENT") {
  return Credentials({
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;
      if (await isLoginRateLimited(email)) throw new LoginRateLimitExceeded();
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, name: true, image: true, passwordHash: true, role: true },
      });
      const passwordMatches = await verifyPassword(password, user?.passwordHash ?? dummyPasswordHash);
      if (!user || !user.passwordHash || !passwordMatches || (requiredRole && user.role !== requiredRole)) {
        if (await recordFailedLogin(email)) throw new LoginRateLimitExceeded();
        return null;
      }
      await clearFailedLogins(email);
      return { id: user.id, email: user.email, name: user.name, image: user.image, role: user.role };
    },
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  trustHost: process.env.AUTH_TRUST_HOST === "true",
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [
    Google({
      allowDangerousEmailAccountLinking: false,
    }),
    createCredentialsProvider("STUDENT"),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") {
        return true;
      }

      return (
        profile !== undefined &&
        "email_verified" in profile &&
        profile.email_verified === true
      );
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
      }

      return token;
    },
    async session({ session, token }) {
      if (!token.sub || !session.user) {
        return session;
      }

      const user = await prisma.user.findUnique({
        where: { id: token.sub },
        select: { id: true, role: true },
      });

      if (!user) {
        return session;
      }

      session.user.id = user.id;
      session.user.role = user.role;
      return session;
    },
  },
});
