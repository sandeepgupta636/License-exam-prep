import "server-only";

import type { Role } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { auth as adminAuth } from "@/admin-auth";

export type AuthenticatedUser = {
  id: string;
  name: string | null;
  email: string | null;
  role: Role;
};

const dashboardForRole: Record<Role, string> = {
  STUDENT: "/student/dashboard",
  ADMIN: "/admin/dashboard",
};

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const session = await auth();
  const user = session?.user;

  if (!user?.id || !user.role) {
    redirect("/login");
  }

  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    role: user.role,
  };
}

export async function requireRole(role: Role): Promise<AuthenticatedUser> {
  const session = role === "ADMIN" ? await adminAuth() : await auth();
  const sessionUser = session?.user;

  if (!sessionUser?.id || !sessionUser.role) {
    redirect(role === "ADMIN" ? "/admin/login" : "/login");
  }

  const user: AuthenticatedUser = {
    id: sessionUser.id,
    name: sessionUser.name ?? null,
    email: sessionUser.email ?? null,
    role: sessionUser.role,
  };

  if (user.role !== role) {
    redirect(dashboardForRole[user.role]);
  }

  return user;
}

export async function authorizeApiRequest(roles: readonly Role[]) {
  const adminSession = roles.includes("ADMIN") ? await adminAuth() : null;
  const studentSession = roles.includes("STUDENT") ? await auth() : null;
  const user = adminSession?.user?.role === "ADMIN" ? adminSession.user : studentSession?.user;

  if (!user?.id || !user.role) {
    return {
      authorized: false as const,
      response: Response.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  if (!roles.includes(user.role)) {
    return {
      authorized: false as const,
      response: Response.json({ error: "Insufficient permissions." }, { status: 403 }),
    };
  }

  return {
    authorized: true as const,
    user: {
      id: user.id,
      name: user.name ?? null,
      email: user.email ?? null,
      role: user.role,
    },
  };
}
