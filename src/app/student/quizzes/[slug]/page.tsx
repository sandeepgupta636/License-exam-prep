import { Suspense } from "react";
import { StudentSectionPage } from "../../section-page";
import { getPublishedQuiz } from "@/lib/quiz/data";
import StartQuizButton from "../start-quiz-button";
import { StudentPageLoading } from "../../section-page";
import styles from "../../student-portal.module.css";

type QuizDetailsPageProps = {
  params: Promise<{ slug: string }>;
};

export default function QuizDetailsPage({ params }: QuizDetailsPageProps) {
  return (
    <Suspense fallback={<StudentPageLoading />}>
      <QuizDetails params={params} />
    </Suspense>
  );
}

async function QuizDetails({ params }: QuizDetailsPageProps) {
  const { slug } = await params;
  const quiz = await getPublishedQuiz(slug);

  return (
    <StudentSectionPage
      eyebrow="NEC COMPUTER ENGINEERING"
      title={quiz.title}
      description={quiz.description}
      emptyTitle="Quiz unavailable"
      emptyDescription="This quiz is not available."
    >
      <section className={styles.quizDetailCard}>
        <div className={styles.quizMeta}>
          <span>{quiz.questionCount} questions</span>
          <span>{quiz.totalMarks} marks</span>
          <span>{quiz.durationMinutes} minutes</span>
        </div>
        <p className={styles.quizDisclaimer}>{quiz.sourceDisclaimer}</p>
        <p className={styles.quizInstructions}>
          Your selected answers are saved as you work. The timer is enforced by
          the server, and scoring is calculated after submission.
        </p>
        <StartQuizButton
          durationMinutes={quiz.durationMinutes}
          slug={quiz.slug}
        />
      </section>
    </StudentSectionPage>
  );
}
