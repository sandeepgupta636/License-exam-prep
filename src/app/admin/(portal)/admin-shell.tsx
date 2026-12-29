"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { adminLogout } from "../login/actions";
import styles from "./admin-portal.module.css";

const navigation = [
  { href: "/admin/dashboard", label: "Overview" },
  { href: "/admin/quizzes", label: "Quizzes & questions" },
  { href: "/admin/users", label: "Users & roles" },
  { href: "/admin/results", label: "Exam attempts" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/subscriptions", label: "Subscriptions" },
];

function initials(name: string | null, email: string | null) {
  const source = name?.trim() || email?.trim() || "Admin";
  return source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export default function AdminShell({
  children,
  name,
  email,
}: {
  children: ReactNode;
  name: string | null;
  email: string | null;
}) {
  const pathname = usePathname();
  return (
    <div className={styles.adminPortal}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/" aria-label="NEC Prep home">
          <span className={styles.brandMark} aria-hidden="true">N</span>
          <span className={styles.brandText}>
            NEC <strong>Prep</strong>
          </span>
        </Link>

        <p className={styles.navCaption}>ADMINISTRATION</p>
        <nav className={styles.navigation} aria-label="Admin navigation">
          {navigation.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`${styles.navLink}${active ? ` ${styles.navLinkActive}` : ""}`}
                href={item.href}
                key={item.href}
              >
                <span className={styles.navMark} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.accountNavigation}>
          <p className={styles.navCaption}>ACCOUNT</p>
          <form action={adminLogout}>
            <button className={styles.navButton} type="submit">
              <span className={styles.navMark} aria-hidden="true" />
              Log out
            </button>
          </form>
        </div>

        <p className={styles.sidebarFooter}>
          Secure administration for NEC Prep.
        </p>
      </aside>

      <div className={styles.mainColumn}>
        <header className={styles.topbar}>
          <div>
            <p className={styles.topbarCaption}>ADMIN PORTAL</p>
            <p className={styles.topbarGreeting}>Content and account management</p>
          </div>
          <div className={styles.userBadge}>
            <span className={styles.avatar}>{initials(name, email)}</span>
            <span className={styles.userIdentity}>
              <strong>{name || "Administrator"}</strong>
              <small>{email || "Admin account"}</small>
            </span>
          </div>
        </header>
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
