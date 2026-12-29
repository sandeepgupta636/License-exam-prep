import { Suspense, type ReactNode } from "react";
import { io } from "next/cache";
import { requireRole } from "@/lib/auth/authorization";
import AdminShell from "./admin-shell";
import styles from "./admin-portal.module.css";

export const instant = false;

function AdminLoading() {
  return <main className={styles.loading}>Loading administrator portal...</main>;
}

async function AuthenticatedAdmin({ children }: { children: ReactNode }) {
  await io();
  const admin = await requireRole("ADMIN");

  return (
    <AdminShell name={admin.name} email={admin.email}>
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AuthenticatedAdmin>{children}</AuthenticatedAdmin>
    </Suspense>
  );
}
