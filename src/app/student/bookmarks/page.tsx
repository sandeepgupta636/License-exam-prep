import { StudentSectionPage } from "../section-page";

export default function BookmarksPage() {
  return (
    <StudentSectionPage
      eyebrow="SAVED QUESTIONS"
      title="Bookmarks"
      description="Return to questions you have saved for later review."
      emptyTitle="No bookmarked questions yet"
      emptyDescription="Bookmark controls will be available inside the quiz experience."
      actionHref="/student/quizzes"
      actionLabel="Explore quizzes"
    />
  );
}
