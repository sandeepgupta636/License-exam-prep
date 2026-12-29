import Link from "next/link";
import { Suspense } from "react";
import { getDashboardQuizOverview } from "@/lib/quiz/data";
import { StudentPageLoading } from "../section-page";
import styles from "../student-portal.module.css";

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<StudentPageLoading />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const overview = await getDashboardQuizOverview();

  return (
    <div>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>YOUR STUDY SPACE</p>
          <h1 className={styles.pageTitle}>Dashboard</h1>
          <p className={styles.pageDescription}>
            Pick up your preparation, explore exam tracks, and follow your
            progress in one place.
          </p>
        </div>
        <Link className={styles.primaryLink} href="/student/quizzes">
          Explore quizzes
        </Link>
      </header>

      <section className={styles.metrics} aria-label="Study statistics">
        <article className={styles.metricCard}>
          <span className={styles.metricIcon} aria-hidden="true">Q</span>
          <div>
            <span className={styles.metricLabel}>Quizzes completed</span>
            <strong className={styles.metricValue}>{overview.completedCount}</strong>
          </div>
        </article>
        <article className={styles.metricCard}>
          <span className={styles.metricIcon} aria-hidden="true">M</span>
          <div>
            <span className={styles.metricLabel}>Mock exams</span>
            <strong className={styles.metricValue}>0</strong>
          </div>
        </article>
        <article className={styles.metricCard}>
          <span className={styles.metricIcon} aria-hidden="true">%</span>
          <div>
            <span className={styles.metricLabel}>Average score</span>
            <strong className={styles.metricValue}>
              {overview.averagePercent === null
                ? "—"
                : `${overview.averagePercent}%`}
            </strong>
          </div>
        </article>
        <article className={styles.metricCard}>
          <span className={styles.metricIcon} aria-hidden="true">S</span>
          <div>
            <span className={styles.metricLabel}>Study streak</span>
            <strong className={styles.metricValue}>—</strong>
          </div>
        </article>
      </section>

      <div className={styles.dashboardGrid}>
        <section className={styles.panel} aria-labelledby="quick-actions-heading">
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle} id="quick-actions-heading">
              Quick actions
            </h2>
          </div>
          <div className={styles.quickActions}>
            <Link className={styles.actionCard} href="/student/quizzes">
              <span className={styles.actionIcon} aria-hidden="true">Q</span>
              <span>
                <strong>Start a new quiz</strong>
                <small>Choose an exam and practice set.</small>
              </span>
            </Link>
            <Link className={styles.actionCard} href="/student/mock-exams">
              <span className={styles.actionIcon} aria-hidden="true">M</span>
              <span>
                <strong>Take a mock exam</strong>
                <small>Try a full-length exam when available.</small>
              </span>
            </Link>
            <Link className={styles.actionCard} href="/student/previous-papers">
              <span className={styles.actionIcon} aria-hidden="true">P</span>
              <span>
                <strong>View previous papers</strong>
                <small>Browse published exam papers.</small>
              </span>
            </Link>
            <Link className={styles.actionCard} href="/student/results">
              <span className={styles.actionIcon} aria-hidden="true">R</span>
              <span>
                <strong>Check your progress</strong>
                <small>Review your completed attempts.</small>
              </span>
            </Link>
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="recent-activity-heading">
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle} id="recent-activity-heading">
              Recent activity
            </h2>
          </div>
          {overview.recentAttempts.length > 0 ? (
            <div className={styles.activityList}>
              {overview.recentAttempts.map((attempt) => (
                <Link
                  className={styles.activityItem}
                  href={`/student/results/${attempt.id}`}
                  key={attempt.id}
                >
                  <span>
                    <strong>{attempt.quiz.title}</strong>
                    <small>
                      {attempt.submittedAt?.toLocaleDateString("en-NP") ??
                        "Completed"}
                    </small>
                  </span>
                  <b>
                    {attempt.score ?? 0}/{attempt.possibleScore ?? 0}
                  </b>
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles.activityEmpty}>
              <div>
                <strong>Your study activity will appear here</strong>
                <p>
                  Complete a quiz to start building your history and performance
                  insights.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      <div className={styles.lowerGrid}>
        <section className={styles.panel} aria-labelledby="exam-tracks-heading">
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle} id="exam-tracks-heading">
              Explore license exams
            </h2>
            <Link className={styles.subtleLink} href="/student/quizzes">
              Browse all
            </Link>
          </div>
          <div className={styles.examList}>
            <article className={styles.examCard}>
              <strong>NEC Engineering</strong>
              <small>Computer, Civil, and Mechanical Engineering</small>
            </article>
            <article className={styles.examCard}>
              <strong>Pharmacy</strong>
              <small>License exam preparation</small>
            </article>
            <article className={styles.examCard}>
              <strong>Health Sciences</strong>
              <small>HA, MBBS, and BSc Nursing</small>
            </article>
          </div>
        </section>

        <section className={`${styles.panel} ${styles.planPanel}`}>
          <div>
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>Your subscription</h2>
              <span className={styles.planStatus}>
                <span className={styles.statusDot} aria-hidden="true" />
                Not active
              </span>
            </div>
            <p>
              Subscription checkout is not connected yet. Your account has no
              paid access.
            </p>
          </div>
          <Link className={styles.secondaryLink} href="/student/subscription">
            View plans
          </Link>
        </section>
      </div>
    </div>
  );
}
