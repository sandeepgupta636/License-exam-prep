import { Suspense } from "react";
import Link from "next/link";
import { getAdminDashboardData } from "@/lib/admin/data";
import styles from "../admin-portal.module.css";

export const instant = false;

function DashboardLoading() {
  return <div className={styles.loading}>Loading administrator overview...</div>;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const data = await getAdminDashboardData();

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>PLATFORM OVERVIEW</p>
          <h1 className={styles.pageTitle}>Dashboard</h1>
          <p className={styles.description}>
            Monitor the question library, student activity, and exam performance.
          </p>
        </div>
      </header>

      <section className={styles.metricGrid} aria-label="Platform statistics">
        <Metric label="Students" value={data.students} />
        <Metric label="Administrators" value={data.admins} />
        <Metric label="Quizzes published" value={`${data.publishedQuizzes} / ${data.quizzes}`} />
        <Metric label="Questions" value={data.questions} />
        <Metric label="Completed attempts" value={data.attempts} />
        <Metric
          label="Average score"
          value={data.averagePercent === null ? "—" : `${data.averagePercent}%`}
        />
      </section>

      <section className={styles.panel} aria-labelledby="recent-attempts-heading">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} id="recent-attempts-heading">
            Recent completed attempts
          </h2>
          <Link className={styles.inlineLink} href="/admin/results">
            View all attempts
          </Link>
        </div>
        {data.recentAttempts.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Quiz</th>
                  <th>Score</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {data.recentAttempts.map((attempt) => (
                  <tr key={attempt.id}>
                    <td>{attempt.user.name || attempt.user.email || "Student"}</td>
                    <td>{attempt.quiz.title}</td>
                    <td>
                      {attempt.score ?? 0} / {attempt.possibleScore ?? 0}
                    </td>
                    <td>
                      {attempt.submittedAt?.toLocaleString("en-NP", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }) ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>
            Completed quiz attempts will appear here.
          </div>
        )}
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Admin shortcuts</h2>
        </div>
        <div className={styles.shortcutLinks}>
          <Link className={styles.secondaryButton} href="/admin/quizzes">
            Manage quizzes and questions
          </Link>
          <Link className={styles.secondaryButton} href="/admin/users">
            Manage users and roles
          </Link>
          <Link className={styles.secondaryButton} href="/admin/results">
            Review exam attempts
          </Link>
        </div>
      </section>
    </>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <article className={styles.metric}>
      <span className={styles.metricLabel}>{label}</span>
      <strong className={styles.metricValue}>
        {typeof value === "number" ? value.toLocaleString("en-NP") : value}
      </strong>
    </article>
  );
}
