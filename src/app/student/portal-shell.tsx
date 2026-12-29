"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import styles from "./student-portal.module.css";

const primaryNavigation = [
  { href: "/student/dashboard", label: "Dashboard" },
  { href: "/student/quizzes", label: "My Quizzes" },
  { href: "/student/mock-exams", label: "Mock Exams" },
  { href: "/student/previous-papers", label: "Previous Papers" },
  { href: "/student/bookmarks", label: "Bookmarks" },
  { href: "/student/wrong-answers", label: "Wrong Answers" },
  { href: "/student/results", label: "Results" },
];

function getInitials(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.trim() || "Student";
  return source
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export default function StudentPortalShell({
  children,
  name,
  email,
}: {
  children: ReactNode;
  name: string | null;
  email: string | null;
}) {
  const pathname = usePathname();
  const [logoutError, setLogoutError] = useState(false);

  async function handleSignOut() {
    setLogoutError(false);
    try {
      await signOut({ redirectTo: "/login" });
    } catch (error) {
      console.error("Student sign-out failed.", error);
      setLogoutError(true);
    }
  }

  return (
    <div className={styles.portal}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/" aria-label="NEC Prep home">
          <span className={styles.brandMark} aria-hidden="true">
            <svg viewBox="0 0 40 36" fill="none">
              <path d="M2 12.5 20 3l18 9.5H2Z" fill="currentColor" />
              <path
                d="M7 16h26v3H7zm2 5h22v3H9zm3 5h16v3H12z"
                fill="currentColor"
              />
              <path d="M16 11.5h8V16h-8z" fill="#dbeafe" />
            </svg>
          </span>
          <span className={styles.brandText}>
            NEC <strong>Prep</strong>
          </span>
        </Link>

        <p className={styles.navCaption}>STUDY SPACE</p>
        <nav className={styles.navigation} aria-label="Student navigation">
          {primaryNavigation.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/student/dashboard" &&
                pathname.startsWith(`${item.href}/`));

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
          <Link
            aria-current={pathname === "/student/subscription" ? "page" : undefined}
            className={`${styles.navLink}${pathname === "/student/subscription" ? ` ${styles.navLinkActive}` : ""}`}
            href="/student/subscription"
          >
            <span className={styles.navMark} aria-hidden="true" />
            Subscription
          </Link>
          <Link
            aria-current={pathname === "/student/profile" ? "page" : undefined}
            className={`${styles.navLink}${pathname === "/student/profile" ? ` ${styles.navLinkActive}` : ""}`}
            href="/student/profile"
          >
            <span className={styles.navMark} aria-hidden="true" />
            Profile
          </Link>
          <button
            className={styles.navButton}
            type="button"
            onClick={handleSignOut}
          >
            <span className={styles.navMark} aria-hidden="true" />
            Log out
          </button>
          {logoutError ? (
            <p className={styles.logoutError} role="alert">
              Could not log out. Please try again.
            </p>
          ) : null}
        </div>

        <p className={styles.sidebarFooter}>
          Focused preparation for learners across Nepal.
        </p>
      </aside>

      <div className={styles.mainColumn}>
        <header className={styles.topbar}>
          <div>
            <p className={styles.topbarCaption}>STUDENT PORTAL</p>
            <p className={styles.topbarGreeting}>
              Welcome back{name ? `, ${name}` : ""}
            </p>
          </div>
          <div className={styles.userBadge}>
            <span className={styles.avatar}>{getInitials(name, email)}</span>
            <span className={styles.userIdentity}>
              <strong>{name || "Student"}</strong>
              <small>{email || "Student account"}</small>
            </span>
          </div>
        </header>
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
