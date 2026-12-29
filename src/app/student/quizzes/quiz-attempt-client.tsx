"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { answerOptions, type AnswerOption, type QuizQuestionView } from "@/lib/quiz/types";
import { saveQuizAnswer, submitQuizAttempt } from "./actions";
import styles from "../student-portal.module.css";

function getInitialAnswers(
  questions: QuizQuestionView[],
): Record<string, AnswerOption | null> {
  const answers: Record<string, AnswerOption | null> = {};

  for (const question of questions) {
    answers[question.id] = question.selectedOption;
  }

  return answers;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

export default function QuizAttemptClient({
  attemptId,
  expiresAt,
  questions,
  sourceDisclaimer,
  title,
}: {
  attemptId: string;
  expiresAt: string;
  questions: QuizQuestionView[];
  sourceDisclaimer: string;
  title: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [answers, setAnswers] = useState(() => getInitialAnswers(questions));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitting = useRef(false);
  const autoSubmitTriggered = useRef(false);

  useEffect(() => {
    const expiresAtMilliseconds = new Date(expiresAt).getTime();
    const updateTimeRemaining = () => {
      setRemainingSeconds(
        Math.max(0, Math.ceil((expiresAtMilliseconds - Date.now()) / 1000)),
      );
    };

    updateTimeRemaining();
    const intervalId = window.setInterval(updateTimeRemaining, 1000);
    return () => window.clearInterval(intervalId);
  }, [expiresAt]);

  const submitAttempt = useCallback(() => {
    if (submitting.current || isPending) {
      return;
    }

    submitting.current = true;
    setIsSubmitting(true);
    setError(null);
    startTransition(async () => {
      const result = await submitQuizAttempt(attemptId);
      if (!result.ok) {
        submitting.current = false;
        setIsSubmitting(false);
        setError(result.error);
        setConfirmingSubmit(false);
        return;
      }

      router.replace(`/student/results/${result.attemptId}`);
    });
  }, [attemptId, isPending, router, startTransition]);

  useEffect(() => {
    if (
      remainingSeconds !== 0 ||
      isPending ||
      submitting.current ||
      autoSubmitTriggered.current
    ) {
      return;
    }

    autoSubmitTriggered.current = true;
    submitAttempt();
  }, [isPending, remainingSeconds, submitAttempt]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.values(answers).filter(Boolean).length;
  const timeExpired = remainingSeconds === 0;

  function handleAnswerSelection(option: AnswerOption) {
    if (isPending || timeExpired) {
      return;
    }

    const previousAnswer = answers[currentQuestion.id] ?? null;
    setAnswers((current) => ({ ...current, [currentQuestion.id]: option }));
    setError(null);

    startTransition(async () => {
      const result = await saveQuizAnswer(
        attemptId,
        currentQuestion.id,
        option,
      );

      if (!result.ok) {
        setAnswers((current) => ({
          ...current,
          [currentQuestion.id]: previousAnswer,
        }));
        setError(result.error);
      }
    });
  }

  return (
    <div className={styles.quizPage}>
      <header className={styles.quizHeader}>
        <div>
          <p className={styles.eyebrow}>TIMED EXAM</p>
          <h1 className={styles.pageTitle}>{title}</h1>
          <p className={styles.pageDescription}>
            Question {currentIndex + 1} of {questions.length} · {answeredCount}{" "}
            answered
          </p>
        </div>
        <div
          className={`${styles.quizTimer}${timeExpired ? ` ${styles.quizTimerExpired}` : ""}`}
          aria-label={
            remainingSeconds === null
              ? "Timer loading"
              : `${Math.floor(remainingSeconds / 60)} minutes ${remainingSeconds % 60} seconds remaining`
          }
        >
          <span>TIME LEFT</span>
          <strong>{remainingSeconds === null ? "--:--" : formatTime(remainingSeconds)}</strong>
        </div>
      </header>

      <p className={styles.quizDisclaimer}>{sourceDisclaimer}</p>

      <div className={styles.quizAttemptLayout}>
        <nav className={styles.quizQuestionNav} aria-label="Question navigation">
          <p className={styles.quizNavHeading}>Questions</p>
          <div className={styles.quizQuestionNumbers}>
            {questions.map((question, index) => {
              const isCurrent = currentIndex === index;
              const isAnswered = Boolean(answers[question.id]);
              const className = [
                styles.quizQuestionNumber,
                isCurrent ? styles.quizQuestionNumberCurrent : "",
                isAnswered ? styles.quizQuestionNumberAnswered : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`Go to question ${question.number}${isAnswered ? ", answered" : ", unanswered"}`}
                  className={className}
                  disabled={isPending}
                  key={question.id}
                  onClick={() => setCurrentIndex(index)}
                  type="button"
                >
                  {question.number}
                </button>
              );
            })}
          </div>
        </nav>

        <section className={styles.quizQuestionCard} aria-labelledby="question-title">
          <p className={styles.quizQuestionNumberLabel}>
            QUESTION {currentQuestion.number}
          </p>
          <h2 id="question-title">{currentQuestion.prompt}</h2>
          <fieldset className={styles.quizOptions} disabled={isPending || timeExpired}>
            <legend className={styles.visuallyHidden}>Choose one answer</legend>
            {answerOptions.map((option) => (
              <label className={styles.quizOption} key={option}>
                <input
                  checked={answers[currentQuestion.id] === option}
                  name={`question-${currentQuestion.id}`}
                  onChange={() => handleAnswerSelection(option)}
                  type="radio"
                  value={option}
                />
                <span className={styles.quizOptionLetter}>{option}</span>
                <span className={styles.quizOptionText}>
                  {currentQuestion.options[option]}
                </span>
              </label>
            ))}
          </fieldset>

          {isPending ? (
            <p className={styles.quizSaveStatus} role="status">
              Saving your answer...
            </p>
          ) : null}
          {error ? (
            <p className={styles.quizError} role="alert">
              {error}
            </p>
          ) : null}

          <div className={styles.quizQuestionControls}>
            <button
              className={styles.quizSecondaryButton}
              disabled={currentIndex === 0 || isPending}
              onClick={() => setCurrentIndex((index) => index - 1)}
              type="button"
            >
              Previous
            </button>
            {currentIndex < questions.length - 1 ? (
              <button
                className={styles.quizPrimaryButton}
                disabled={isPending}
                onClick={() => setCurrentIndex((index) => index + 1)}
                type="button"
              >
                Next question
              </button>
            ) : null}
          </div>
        </section>
      </div>

      <footer className={styles.quizSubmitBar}>
        {confirmingSubmit && !timeExpired ? (
          <div className={styles.quizConfirm}>
            <p>
              Submit with {questions.length - answeredCount} unanswered{" "}
              {questions.length - answeredCount === 1 ? "question" : "questions"}?
            </p>
            <button
              className={styles.quizSecondaryButton}
              disabled={isPending}
              onClick={() => setConfirmingSubmit(false)}
              type="button"
            >
              Keep working
            </button>
            <button
              className={styles.quizPrimaryButton}
              disabled={isPending}
              onClick={submitAttempt}
              type="button"
            >
              Confirm submission
            </button>
          </div>
        ) : (
          <>
            <p>
              {timeExpired
                ? "Time is up. Your saved answers are being submitted."
                : `${answeredCount} of ${questions.length} questions answered.`}
            </p>
            <button
              className={styles.quizPrimaryButton}
              disabled={isPending || isSubmitting}
              onClick={() =>
                timeExpired ? submitAttempt() : setConfirmingSubmit(true)
              }
              type="button"
            >
              {isSubmitting
                ? "Submitting..."
                : isPending
                  ? "Saving answer..."
                : timeExpired
                  ? "Retry submission"
                  : "Submit exam"}
            </button>
          </>
        )}
      </footer>
    </div>
  );
}
