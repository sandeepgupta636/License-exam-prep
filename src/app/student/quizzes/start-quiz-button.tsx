"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { startQuiz } from "./actions";
import styles from "../student-portal.module.css";

export default function StartQuizButton({
  slug,
  durationMinutes,
}: {
  slug: string;
  durationMinutes: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleStart() {
    setError(null);
    startTransition(async () => {
      const result = await startQuiz(slug);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push(`/student/quizzes/attempt/${result.attemptId}`);
    });
  }

  return (
    <div className={styles.quizStart}>
      <button
        className={styles.quizPrimaryButton}
        disabled={isPending}
        onClick={handleStart}
        type="button"
      >
        {isPending ? "Starting quiz..." : `Start ${durationMinutes}-minute quiz`}
      </button>
      {error ? (
        <p className={styles.quizError} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
