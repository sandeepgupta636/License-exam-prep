import { Suspense } from "react";
import Link from "next/link";
import { getAdminQuiz } from "@/lib/admin/data";
import type { AnswerOption } from "@/lib/quiz/types";
import {
  AddQuestionForm,
  DeleteQuestionForm,
  EditQuestionForm,
  QuizMetadataForm,
} from "../../admin-forms";
import styles from "../../admin-portal.module.css";

export const instant = false;

type AdminQuizPageProps = {
  params: Promise<{ quizId: string }>;
};

function QuizEditorLoading() {
  return <div className={styles.loading}>Loading quiz editor...</div>;
}

export default function AdminQuizEditorPage({ params }: AdminQuizPageProps) {
  return (
    <Suspense fallback={<QuizEditorLoading />}>
      <QuizEditor params={params} />
    </Suspense>
  );
}

async function QuizEditor({ params }: AdminQuizPageProps) {
  const { quizId } = await params;
  const quiz = await getAdminQuiz(quizId);
  const questionsLocked = quiz._count.attempts > 0;

  return (
    <>
      <header className={styles.pageHeader}>
        <div>
          <Link className={styles.inlineLink} href="/admin/quizzes">
            Back to quiz library
          </Link>
          <p className={styles.eyebrow}>QUIZ EDITOR</p>
          <h1 className={styles.pageTitle}>{quiz.title}</h1>
          <p className={styles.description}>
            {quiz.questions.length} questions · {quiz.totalMarks} marks ·{" "}
            {quiz.durationMinutes} minutes · {quiz._count.attempts} attempts
          </p>
        </div>
      </header>

      <section className={styles.panel} aria-labelledby="quiz-settings-heading">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} id="quiz-settings-heading">
            Quiz settings
          </h2>
        </div>
        <QuizMetadataForm quiz={quiz} />
      </section>

      <section className={styles.panel} aria-labelledby="question-bank-heading">
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle} id="question-bank-heading">
            Question bank ({quiz.questions.length})
          </h2>
        </div>
        {questionsLocked ? (
          <p className={styles.notice}>
            Questions are locked because students have started attempts. Create
            a new quiz version to change the question bank.
          </p>
        ) : null}
        {quiz.questions.length ? (
          <div className={styles.questionList}>
            {quiz.questions.map((question) => (
              <details className={styles.questionItem} key={question.id}>
                <summary className={styles.questionSummary}>
                  <span>
                    Q{question.number}. {question.prompt}
                  </span>
                  <span>
                    {question.needsReview ? (
                      <span className={`${styles.status} ${styles.statusDraft}`}>
                        Needs review
                      </span>
                    ) : null}
                    <span className={styles.userSecondary}>
                      {question.points} mark{question.points === 1 ? "" : "s"}
                    </span>
                  </span>
                </summary>
                <div className={styles.questionDetails}>
                  <p>
                    Answer: {question.correctOption} ·{" "}
                    {({
                      A: question.optionA,
                      B: question.optionB,
                      C: question.optionC,
                      D: question.optionD,
                    } satisfies Record<AnswerOption, string>)[
                      question.correctOption
                    ]}
                  </p>
                  {question.reviewNote ? <p>{question.reviewNote}</p> : null}
                  {!questionsLocked ? (
                    <>
                      <EditQuestionForm quizId={quiz.id} question={question} />
                      <DeleteQuestionForm
                        quizId={quiz.id}
                        questionId={question.id}
                      />
                    </>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        ) : (
          <div className={styles.emptyState}>
            This quiz has no questions yet. Add questions before publishing.
          </div>
        )}
      </section>

      {!questionsLocked ? (
        <section className={styles.panel} aria-labelledby="add-question-heading">
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle} id="add-question-heading">
              Add a question
            </h2>
          </div>
          <AddQuestionForm quizId={quiz.id} />
        </section>
      ) : null}
    </>
  );
}
