import { StudentSectionPage } from "../section-page";

export default function MockExamsPage() {
  return (
    <StudentSectionPage
      eyebrow="FULL-LENGTH PRACTICE"
      title="Mock Exams"
      description="Practice under exam-like timing and review your performance."
      emptyTitle="No mock exams available yet"
      emptyDescription="Mock exams will appear here after question sets and exam timing rules are configured."
      actionHref="/student/quizzes"
      actionLabel="View exam categories"
    />
  );
}
