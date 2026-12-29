import Link from "next/link";
import { Suspense } from "react";
import { getWrongAnswersForCurrentStudent } from "@/lib/quiz/data";
import { StudentPageLoading, StudentSectionPage } from "../section-page";
import styles from "../student-portal.module.css";

export default function WrongAnswersPage() {
  return (
    <Suspense fallback={<StudentPageLoading />}>
      <WrongAnswerReview />
    </Suspense>
  );
}

async function WrongAnswerReview() {
  const wrongAnswers = await getWrongAnswersForCurrentStudent();

  return (
    <StudentSectionPage
      eyebrow="TARGETED REVIEW"
      title="Wrong Answers"
      description="Review missed questions and focus your next study session."
      emptyTitle="No incorrect answers to review"
      emptyDescription="After you complete quizzes, incorrectly answered questions will be collected here."
      actionHref="/student/quizzes"
      actionLabel="Explore quizzes"
    >
      {wrongAnswers.length > 0 ? (
        <div className={styles.reviewList}>
          {wrongAnswers.map((answer) => {
            const options = {
              A: answer.question.optionA,
              B: answer.question.optionB,
              C: answer.question.optionC,
              D: answer.question.optionD,
            };
            const selectedAnswer = answer.selectedOption
              ? `${answer.selectedOption}. ${options[answer.selectedOption]}`
              : "Not answered";
            const correctAnswer = answer.correctOption
              ? `${answer.correctOption}. ${options[answer.correctOption]}`
              : "Not available";

            return (
              <article
                className={styles.reviewCard}
                key={`${answer.attempt.id}-${answer.question.number}`}
              >
                <div className={styles.reviewCardHeader}>
                  <p className={styles.quizQuestionNumberLabel}>
                    QUESTION {answer.question.number} · {answer.attempt.quiz.title}
                  </p>
                  {answer.question.needsReview ? (
                    <span className={styles.reviewBadge}>Verify source key</span>
                  ) : null}
                </div>
                <h2>{answer.question.prompt}</h2>
                <p className={styles.reviewAnswerWrong}>
                  Your answer: {selectedAnswer}
                </p>
                <p className={styles.reviewAnswerCorrect}>
                  Correct answer in source key: {correctAnswer}
                </p>
                {answer.question.reviewNote ? (
                  <p className={styles.quizDisclaimer}>
                    Source note: {answer.question.reviewNote}
                  </p>
                ) : null}
                <Link
                  className={styles.subtleLink}
                  href={`/student/results/${answer.attempt.id}`}
                >
                  Review full result
                </Link>
              </article>
            );
          })}
        </div>
      ) : null}
    </StudentSectionPage>
  );
}
