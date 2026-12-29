import { StudentSectionPage } from "../section-page";

export default function PreviousPapersPage() {
  return (
    <StudentSectionPage
      eyebrow="PAST EXAM RESOURCES"
      title="Previous Papers"
      description="Find published past papers and use them to guide your revision."
      emptyTitle="No papers have been added yet"
      emptyDescription="Previous papers will be listed here once approved resources are uploaded."
      actionHref="/student/quizzes"
      actionLabel="Browse exam categories"
    />
  );
}
