import Link from "next/link";
import { Suspense } from "react";
import { getPublishedQuizzes } from "@/lib/quiz/data";
import {
  StudentPageLoading,
  StudentSectionPage,
} from "../section-page";
import styles from "../student-portal.module.css";

const examCategories = [
  {
    title: "NEC Engineering",
    description: "Professional engineering license preparation.",
    detail: "Computer · Civil · Mechanical",
  },
  {
    title: "Pharmacy",
    description: "Practice for pharmacy licensing exams.",
    detail: "Pharmacy",
  },
  {
    title: "Health Assistant",
    description: "Review health assistant exam topics.",
    detail: "HA",
  },
  {
    title: "MBBS",
    description: "Practice medical licensing questions.",
    detail: "Medical",
  },
  {
    title: "BSc Nursing",
    description: "Prepare with nursing exam practice.",
    detail: "Nursing",
  },
];

export default function QuizzesPage() {
  return (
    <Suspense fallback={<StudentPageLoading />}>
      <QuizCatalog />
    </Suspense>
  );
}

async function QuizCatalog() {
  const quizzes = await getPublishedQuizzes();

  return (
    <StudentSectionPage
      eyebrow="PRACTICE LIBRARY"
      title="My Quizzes"
      description="Choose a license exam and specialization to find practice sets."
      emptyTitle="Quiz sets are not published yet"
      emptyDescription="The exam catalog is ready, but there are no question sets available to start."
    >
      <div className={styles.categoryGrid}>
        {examCategories.map((exam) => (
          <article className={styles.categoryCard} key={exam.title}>
            <h2>{exam.title}</h2>
            <p>{exam.description}</p>
            <span className={styles.categoryTag}>{exam.detail}</span>
          </article>
        ))}
      </div>

      {quizzes.length > 0 ? (
        <section className={styles.quizGrid} aria-label="Available quizzes">
          {quizzes.map((quiz) => (
            <article className={styles.quizCard} key={quiz.slug}>
              <p className={styles.eyebrow}>NEC COMPUTER ENGINEERING</p>
              <h2>{quiz.title}</h2>
              <p className={styles.quizDescription}>{quiz.description}</p>
              <div className={styles.quizMeta}>
                <span>{quiz._count.questions} questions</span>
                <span>{quiz.totalMarks} marks</span>
                <span>{quiz.durationMinutes} minutes</span>
              </div>
              <Link
                className={styles.primaryLink}
                href={`/student/quizzes/${quiz.slug}`}
              >
                View quiz
              </Link>
            </article>
          ))}
        </section>
      ) : (
        <div className={styles.emptyPanel}>
          <span className={styles.emptyIcon} aria-hidden="true">Q</span>
          <div>
            <h2>Question sets are being prepared</h2>
            <p>
              No quizzes can be started until a question set is published.
              Scores and answer keys are handled on the server.
            </p>
            <Link className={styles.subtleLink} href="/student/dashboard">
              Return to dashboard
            </Link>
          </div>
        </div>
      )}
    </StudentSectionPage>
  );
}
