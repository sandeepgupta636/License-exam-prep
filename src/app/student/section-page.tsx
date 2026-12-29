import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./student-portal.module.css";

export function StudentPageLoading() {
  return (
    <div className={styles.dataLoading} role="status">
      Loading your study space...
    </div>
  );
}

export function StudentSectionPage({
  eyebrow,
  title,
  description,
  emptyTitle,
  emptyDescription,
  actionHref = "/student/dashboard",
  actionLabel = "Back to dashboard",
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  actionHref?: string;
  actionLabel?: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h1 className={styles.pageTitle}>{title}</h1>
          <p className={styles.pageDescription}>{description}</p>
        </div>
        <Link className={styles.secondaryLink} href="/student/dashboard">
          Dashboard
        </Link>
      </header>
      {children ?? (
        <section className={styles.emptyPanel}>
          <span className={styles.emptyIcon} aria-hidden="true">N</span>
          <div>
            <h2>{emptyTitle}</h2>
            <p>{emptyDescription}</p>
            {actionHref !== "/student/dashboard" ? (
              <Link className={styles.subtleLink} href={actionHref}>
                {actionLabel}
              </Link>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}
