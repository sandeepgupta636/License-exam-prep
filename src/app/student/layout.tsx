import { Suspense, type ReactNode } from "react";
import { io } from "next/cache";
import { requireRole } from "@/lib/auth/authorization";
import StudentPortalShell from "./portal-shell";
import styles from "./student-portal.module.css";

export const instant = false;

function PortalLoading() {
  return (
    <main className={styles.loading}>
      <p>Loading your student portal...</p>
    </main>
  );
}

async function AuthenticatedPortal({
  children,
}: {
  children: ReactNode;
}) {
  await io();
  const user = await requireRole("STUDENT");

  return (
    <StudentPortalShell name={user.name} email={user.email}>
      {children}
    </StudentPortalShell>
  );
}

export default function StudentLayout({
  children,
}: LayoutProps<"/student">) {
  return (
    <Suspense fallback={<PortalLoading />}>
      <AuthenticatedPortal>{children}</AuthenticatedPortal>
    </Suspense>
  );
}
