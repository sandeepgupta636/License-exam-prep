import { Suspense } from "react";
import Link from "next/link";
import { getAdminQuizzes } from "@/lib/admin/data";
import { CreateQuizForm } from "../admin-forms";
import styles from "../admin-portal.module.css";

export const instant = false;

function QuizzesLoading() {
  return <div className={styles.loading}>Loading quizzes...</div>;
}

export default function AdminQuizzesPage() {
  return (
    <Suspense fallback={<QuizzesLoading />}>
      <QuizManagement />
    </Suspense>
  );
}

async function QuizManagement() {
  const quizzes = await getAdminQuizzes();

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>CONTENT LIBRARY</p>
          <h1 className={styles.pageTitle}>Quizzes &amp; questions</h1>
          <p className={styles.description}>
            Create draft quizzes, manage question banks, and publish verified
            practice exams for students.
          </p>
        </div>
      </header>

      <section className={styles.panel} aria-labelledby="create-quiz-heading">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} id="create-quiz-heading">
            Create a quiz
          </h2>
        </div>
        <CreateQuizForm />
      </section>

      <section className={styles.panel} aria-labelledby="quiz-list-heading">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} id="quiz-list-heading">
            Quiz library ({quizzes.length})
          </h2>
        </div>
        {quizzes.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Quiz</th>
                  <th>Status</th>
                  <th>Questions</th>
                  <th>Attempts</th>
                  <th>Marks / time</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {quizzes.map((quiz) => (
                  <tr key={quiz.id}>
                    <td>
                      <strong>{quiz.title}</strong>
                      <span className={styles.userSecondary}>/{quiz.slug}</span>
                    </td>
                    <td>
                      <span
                        className={`${styles.status} ${
                          quiz.isPublished
                            ? styles.statusPublished
                            : styles.statusDraft
                        }`}
                      >
                        {quiz.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td>{quiz._count.questions}</td>
                    <td>{quiz._count.attempts}</td>
                    <td>
                      {quiz.totalMarks} / {quiz.durationMinutes} min
                    </td>
                    <td>{quiz.updatedAt.toLocaleDateString("en-NP")}</td>
                    <td>
                      <Link
                        className={styles.inlineLink}
                        href={`/admin/quizzes/${quiz.id}`}
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles.emptyState}>
            Create a draft above to start building the question library.
          </div>
        )}
      </section>
    </>
  );
}
