import { Suspense } from "react";
import { getAttemptForCurrentStudent } from "@/lib/quiz/data";
import QuizAttemptClient from "../../quiz-attempt-client";
import { StudentPageLoading } from "../../../section-page";

type QuizAttemptPageProps = {
  params: Promise<{ attemptId: string }>;
};

export default function QuizAttemptPage({ params }: QuizAttemptPageProps) {
  return (
    <Suspense fallback={<StudentPageLoading />}>
      <QuizAttemptContent params={params} />
    </Suspense>
  );
}

async function QuizAttemptContent({ params }: QuizAttemptPageProps) {
  const { attemptId } = await params;
  const attempt = await getAttemptForCurrentStudent(attemptId);

  return (
    <QuizAttemptClient
      attemptId={attempt.id}
      expiresAt={attempt.expiresAt}
      questions={attempt.questions}
      sourceDisclaimer={attempt.sourceDisclaimer}
      title={attempt.title}
    />
  );
}
