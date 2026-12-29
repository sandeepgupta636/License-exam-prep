import { Suspense } from "react";
import { getAttemptResultForCurrentStudent } from "@/lib/quiz/data";
import { answerOptions } from "@/lib/quiz/types";
import {
  StudentPageLoading,
  StudentSectionPage,
} from "../../section-page";
import styles from "../../student-portal.module.css";

type QuizResultPageProps = {
  params: Promise<{ attemptId: string }>;
};

export default function QuizResultPage({ params }: QuizResultPageProps) {
  return (
    <Suspense fallback={<StudentPageLoading />}>
      <QuizResultContent params={params} />
    </Suspense>
  );
}

async function QuizResultContent({ params }: QuizResultPageProps) {
  const { attemptId } = await params;
  const attempt = await getAttemptResultForCurrentStudent(attemptId);
  const score = attempt.score ?? 0;
  const possibleScore = attempt.possibleScore ?? 0;
  const percent =
    possibleScore > 0 ? Math.round((score / possibleScore) * 100) : 0;

  return (
    <StudentSectionPage
      eyebrow="ATTEMPT REVIEW"
      title="Quiz result"
      description={attempt.quiz.title}
      emptyTitle="Result unavailable"
      emptyDescription="This quiz result is not available."
    >
      <section className={styles.resultSummary}>
        <div>
          <p className={styles.eyebrow}>FINAL SCORE</p>
          <p className={styles.resultSummaryScore}>
            {score} <span>/ {possibleScore}</span>
          </p>
          <p className={styles.pageDescription}>
            {percent}% · Submitted{" "}
            {attempt.submittedAt?.toLocaleString("en-NP") ?? "just now"}
          </p>
        </div>
        <p className={styles.quizDisclaimer}>{attempt.quiz.sourceDisclaimer}</p>
      </section>

      <div className={styles.reviewList}>
        {attempt.answers.map((answer) => {
          const options = {
            A: answer.question.optionA,
            B: answer.question.optionB,
            C: answer.question.optionC,
            D: answer.question.optionD,
          };
          const selected = answer.selectedOption;
          const correct = answer.correctOption;
          const status = answer.isCorrect
            ? "Correct"
            : selected
              ? "Incorrect"
              : "Not answered";

          return (
            <article
              className={styles.reviewCard}
              key={answer.question.number}
            >
              <div className={styles.reviewCardHeader}>
                <p className={styles.quizQuestionNumberLabel}>
                  QUESTION {answer.question.number}
                </p>
                <div className={styles.reviewBadges}>
                  <span
                    className={
                      answer.isCorrect
                        ? styles.correctBadge
                        : styles.incorrectBadge
                    }
                  >
                    {status}
                  </span>
                  {answer.question.needsReview ? (
                    <span className={styles.reviewBadge}>Verify source key</span>
                  ) : null}
                </div>
              </div>
              <h2>{answer.question.prompt}</h2>
              <div className={styles.reviewOptions}>
                {answerOptions.map((option) => (
                  <p
                    className={[
                      styles.reviewOption,
                      correct === option ? styles.reviewOptionCorrect : "",
                      selected === option && selected !== correct
                        ? styles.reviewOptionSelectedWrong
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    key={option}
                  >
                    <strong>{option}.</strong> {options[option]}
                    {correct === option ? " — Answer key" : ""}
                    {selected === option && selected !== correct
                      ? " — Your answer"
                      : ""}
                  </p>
                ))}
              </div>
              {answer.question.reviewNote ? (
                <p className={styles.quizDisclaimer}>
                  Source note: {answer.question.reviewNote}
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </StudentSectionPage>
  );
}
