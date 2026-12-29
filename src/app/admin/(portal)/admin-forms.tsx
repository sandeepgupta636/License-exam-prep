"use client";

import type { Role } from "@prisma/client";
import {
  useActionState,
  type FormEvent,
} from "react";
import {
  answerOptions,
  type AnswerOption,
} from "@/lib/quiz/types";
import {
  createQuestion,
  createQuiz,
  deleteQuestion,
  updateQuestion,
  updateQuizMetadata,
  updateUserRole,
} from "@/lib/admin/actions";
import {
  initialAdminFormState,
  type AdminFormState,
} from "@/lib/admin/types";
import styles from "./admin-portal.module.css";

function Feedback({ state }: { state: AdminFormState }) {
  if (!state.message) {
    return null;
  }

  return (
    <p
      className={`${styles.formMessage} ${
        state.kind === "success" ? styles.messageSuccess : styles.messageError
      }`}
      role={state.kind === "error" ? "alert" : "status"}
    >
      {state.message}
    </p>
  );
}

export function CreateQuizForm() {
  const [state, formAction, isPending] = useActionState(
    createQuiz,
    initialAdminFormState,
  );

  return (
    <form action={formAction} className={styles.formGrid}>
      <div className={styles.field}>
        <label htmlFor="new-quiz-title">Quiz title</label>
        <input
          autoComplete="off"
          className={styles.input}
          id="new-quiz-title"
          maxLength={120}
          name="title"
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="new-quiz-slug">URL slug</label>
        <input
          autoComplete="off"
          className={styles.input}
          id="new-quiz-slug"
          maxLength={120}
          name="slug"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          placeholder="computer-engineering-practice"
          required
        />
      </div>
      <div className={`${styles.field} ${styles.fieldWide}`}>
        <label htmlFor="new-quiz-description">Description</label>
        <textarea
          className={styles.textarea}
          id="new-quiz-description"
          maxLength={2000}
          name="description"
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="new-quiz-duration">Duration (minutes)</label>
        <input
          className={styles.input}
          id="new-quiz-duration"
          max={480}
          min={1}
          name="durationMinutes"
          required
          type="number"
          defaultValue={120}
        />
      </div>
      <div className={`${styles.field} ${styles.fieldWide}`}>
        <label htmlFor="new-quiz-disclaimer">Answer-key notice</label>
        <textarea
          className={styles.textarea}
          defaultValue="Verify the answer key before publishing this quiz."
          id="new-quiz-disclaimer"
          maxLength={1000}
          name="sourceDisclaimer"
          required
        />
      </div>
      <div className={styles.formActions}>
        <button className={styles.primaryButton} disabled={isPending} type="submit">
          {isPending ? "Creating..." : "Create draft"}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function QuizMetadataForm({
  quiz,
}: {
  quiz: {
    id: string;
    title: string;
    slug: string;
    description: string;
    sourceDisclaimer: string;
    durationMinutes: number;
    isPublished: boolean;
  };
}) {
  const action = updateQuizMetadata.bind(null, quiz.id);
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminFormState,
  );

  return (
    <form action={formAction} className={styles.formGrid}>
      <div className={styles.field}>
        <label htmlFor="quiz-title">Quiz title</label>
        <input
          className={styles.input}
          defaultValue={quiz.title}
          id="quiz-title"
          maxLength={120}
          name="title"
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="quiz-slug">Student URL slug</label>
        <input
          className={styles.input}
          defaultValue={quiz.slug}
          id="quiz-slug"
          maxLength={120}
          name="slug"
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          required
        />
      </div>
      <div className={`${styles.field} ${styles.fieldWide}`}>
        <label htmlFor="quiz-description">Description</label>
        <textarea
          className={styles.textarea}
          defaultValue={quiz.description}
          id="quiz-description"
          maxLength={2000}
          name="description"
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="quiz-duration">Duration (minutes)</label>
        <input
          className={styles.input}
          defaultValue={quiz.durationMinutes}
          id="quiz-duration"
          max={480}
          min={1}
          name="durationMinutes"
          required
          type="number"
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="quiz-published">Publication</label>
        <select
          className={styles.select}
          defaultValue={String(quiz.isPublished)}
          id="quiz-published"
          name="isPublished"
        >
          <option value="false">Draft — hidden from students</option>
          <option value="true">Published — available to students</option>
        </select>
      </div>
      <div className={`${styles.field} ${styles.fieldWide}`}>
        <label htmlFor="quiz-disclaimer">Answer-key notice</label>
        <textarea
          className={styles.textarea}
          defaultValue={quiz.sourceDisclaimer}
          id="quiz-disclaimer"
          maxLength={1000}
          name="sourceDisclaimer"
          required
        />
      </div>
      <div className={styles.formActions}>
        <button className={styles.primaryButton} disabled={isPending} type="submit">
          {isPending ? "Saving..." : "Save quiz settings"}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

type AdminQuestion = {
  id: string;
  number: number;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: AnswerOption;
  points: number;
  needsReview: boolean;
  reviewNote: string | null;
};

function QuestionFields({ question }: { question?: AdminQuestion }) {
  const prefix = question ? `question-${question.number}` : "new-question";
  const options = {
    A: question?.optionA ?? "",
    B: question?.optionB ?? "",
    C: question?.optionC ?? "",
    D: question?.optionD ?? "",
  };

  return (
    <div className={styles.formGrid}>
      <div className={`${styles.field} ${styles.fieldWide}`}>
        <label htmlFor={`${prefix}-prompt`}>Question</label>
        <textarea
          className={styles.textarea}
          defaultValue={question?.prompt}
          id={`${prefix}-prompt`}
          maxLength={3000}
          name="prompt"
          required
        />
      </div>
      {answerOptions.map((option) => (
        <div className={styles.field} key={option}>
          <label htmlFor={`${prefix}-option-${option}`}>
            Option {option}
          </label>
          <textarea
            className={styles.textarea}
            defaultValue={options[option]}
            id={`${prefix}-option-${option}`}
            maxLength={1000}
            name={`option${option}`}
            required
          />
        </div>
      ))}
      <div className={styles.field}>
        <label htmlFor={`${prefix}-correct`}>Answer key</label>
        <select
          className={styles.select}
          defaultValue={question?.correctOption ?? "A"}
          id={`${prefix}-correct`}
          name="correctOption"
        >
          {answerOptions.map((option) => (
            <option key={option} value={option}>
              Option {option}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor={`${prefix}-points`}>Marks</label>
        <input
          className={styles.input}
          defaultValue={question?.points ?? 1}
          id={`${prefix}-points`}
          max={100}
          min={1}
          name="points"
          required
          type="number"
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={`${prefix}-review`}>Answer verification</label>
        <select
          className={styles.select}
          defaultValue={String(question?.needsReview ?? false)}
          id={`${prefix}-review`}
          name="needsReview"
        >
          <option value="false">Verified</option>
          <option value="true">Flag for review</option>
        </select>
      </div>
      <div className={`${styles.field} ${styles.fieldWide}`}>
        <label htmlFor={`${prefix}-review-note`}>Review note (optional)</label>
        <textarea
          className={styles.textarea}
          defaultValue={question?.reviewNote ?? ""}
          id={`${prefix}-review-note`}
          maxLength={1000}
          name="reviewNote"
        />
      </div>
    </div>
  );
}

export function AddQuestionForm({ quizId }: { quizId: string }) {
  const action = createQuestion.bind(null, quizId);
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminFormState,
  );

  return (
    <form action={formAction} className={styles.formStack}>
      <QuestionFields />
      <div className={styles.formActions}>
        <button className={styles.primaryButton} disabled={isPending} type="submit">
          {isPending ? "Adding..." : "Add question"}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function EditQuestionForm({
  quizId,
  question,
}: {
  quizId: string;
  question: AdminQuestion;
}) {
  const action = updateQuestion.bind(null, quizId, question.id);
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminFormState,
  );

  return (
    <form action={formAction} className={styles.formStack}>
      <QuestionFields question={question} />
      <div className={styles.formActions}>
        <button className={styles.primaryButton} disabled={isPending} type="submit">
          {isPending ? "Saving..." : "Save question"}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function DeleteQuestionForm({
  quizId,
  questionId,
}: {
  quizId: string;
  questionId: string;
}) {
  const action = deleteQuestion.bind(null, quizId, questionId);
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminFormState,
  );

  function confirmRemoval(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm("Remove this question from the quiz?")) {
      event.preventDefault();
    }
  }

  return (
    <form action={formAction} onSubmit={confirmRemoval}>
      <button className={styles.dangerButton} disabled={isPending} type="submit">
        {isPending ? "Removing..." : "Remove question"}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function UserRoleForm({
  userId,
  role,
}: {
  userId: string;
  role: Role;
}) {
  const action = updateUserRole.bind(null, userId);
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminFormState,
  );

  return (
    <form action={formAction} className={styles.roleForm}>
      <select
        aria-label="User role"
        className={styles.select}
        defaultValue={role}
        name="role"
      >
        <option value="STUDENT">Student</option>
        <option value="ADMIN">Admin</option>
      </select>
      <button className={styles.secondaryButton} disabled={isPending} type="submit">
        {isPending ? "Saving..." : "Update"}
      </button>
      <Feedback state={state} />
    </form>
  );
}
