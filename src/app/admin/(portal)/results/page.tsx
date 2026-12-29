import { Suspense } from "react";
import { getAdminResults } from "@/lib/admin/data";
import styles from "../admin-portal.module.css";

export const instant = false;

function ResultsLoading() {
  return <div className={styles.loading}>Loading exam attempts...</div>;
}

export default function AdminResultsPage() {
  return (
    <Suspense fallback={<ResultsLoading />}>
      <AttemptResults />
    </Suspense>
  );
}

async function AttemptResults() {
  const attempts = await getAdminResults();

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>ASSESSMENT ACTIVITY</p>
          <h1 className={styles.pageTitle}>Exam attempts</h1>
          <p className={styles.description}>
            Review submitted scores and monitor attempts currently in progress.
          </p>
        </div>
      </header>

      <section className={styles.panel} aria-labelledby="attempts-heading">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} id="attempts-heading">
            Latest attempts ({attempts.length})
          </h2>
          <span className={styles.userSecondary}>Up to 100 most recent</span>
        </div>
        {attempts.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Quiz</th>
                  <th>Started</th>
                  <th>Score</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((attempt) => {
                  return (
                    <tr key={attempt.id}>
                      <td>
                        <span className={styles.userPrimary}>
                          {attempt.user.name || "Unnamed account"}
                        </span>
                        <span className={styles.userSecondary}>
                          {attempt.user.email || "No email address"}
                        </span>
                      </td>
                      <td>{attempt.quiz.title}</td>
                      <td>
                        {attempt.startedAt.toLocaleString("en-NP", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>
                      <td>
                        {attempt.submittedAt
                          ? `${attempt.score ?? 0} / ${attempt.possibleScore ?? 0}`
                          : "—"}
                      </td>
                      <td>
                        <span
                          className={`${styles.status} ${
                            attempt.status === "Submitted"
                              ? styles.statusPublished
                              : styles.statusDraft
                          }`}
                        >
                          {attempt.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>
            Exam attempts will appear when students begin a quiz.
          </div>
        )}
      </section>
    </>
  );
}
