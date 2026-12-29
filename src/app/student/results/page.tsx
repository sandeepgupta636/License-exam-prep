import Link from "next/link";
import { Suspense } from "react";
import { getQuizResultsForCurrentStudent } from "@/lib/quiz/data";
import { StudentPageLoading, StudentSectionPage } from "../section-page";
import styles from "../student-portal.module.css";

export default function ResultsPage() {
  return (
    <Suspense fallback={<StudentPageLoading />}>
      <QuizResults />
    </Suspense>
  );
}

async function QuizResults() {
  const attempts = await getQuizResultsForCurrentStudent();

  return (
    <StudentSectionPage
      eyebrow="PERFORMANCE"
      title="Results"
      description="Track scores and review completed quiz attempts."
      emptyTitle="Your results will appear here"
      emptyDescription="There are no completed quiz attempts yet."
      actionHref="/student/quizzes"
      actionLabel="Explore quizzes"
    >
      {attempts.length > 0 ? (
        <div className={styles.resultList}>
          {attempts.map((attempt) => {
            const score = attempt.score ?? 0;
            const possibleScore = attempt.possibleScore ?? 0;
            const percent =
              possibleScore > 0
                ? Math.round((score / possibleScore) * 100)
                : 0;

            return (
              <Link
                className={styles.resultCard}
                href={`/student/results/${attempt.id}`}
                key={attempt.id}
              >
                <span className={styles.resultIdentity}>
                  <strong>{attempt.quiz.title}</strong>
                  <small>
                    {attempt.submittedAt?.toLocaleString("en-NP") ??
                      "Submitted"}
                  </small>
                </span>
                <span className={styles.resultScore}>
                  <strong>
                    {score}/{possibleScore}
                  </strong>
                  <small>{percent}%</small>
                </span>
              </Link>
            );
          })}
        </div>
      ) : null}
    </StudentSectionPage>
  );
}
