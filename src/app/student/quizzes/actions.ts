"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { answerOptions } from "@/lib/quiz/types";

const quizSlugSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);
const attemptIdSchema = z.string().min(1).max(64);
const saveAnswerSchema = z.object({
  attemptId: attemptIdSchema,
  questionId: z.string().min(1).max(64),
  selectedOption: z.enum(answerOptions),
});

type ActionResult =
  | { ok: true; attemptId: string }
  | { ok: false; error: string };

export async function startQuiz(slug: string): Promise<ActionResult> {
  const parsedSlug = quizSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return { ok: false, error: "This quiz is not available." };
  }

  const user = await requireRole("STUDENT");
  const quiz = await prisma.quiz.findFirst({
    where: { slug: parsedSlug.data, isPublished: true },
    select: {
      id: true,
      durationMinutes: true,
      _count: { select: { questions: true } },
    },
  });

  if (!quiz || quiz._count.questions === 0) {
    return { ok: false, error: "This quiz is not available yet." };
  }

  const existingAttempt = await prisma.quizAttempt.findFirst({
    where: {
      quizId: quiz.id,
      userId: user.id,
      submittedAt: null,
    },
    orderBy: { startedAt: "desc" },
    select: { id: true },
  });

  if (existingAttempt) {
    return { ok: true, attemptId: existingAttempt.id };
  }

  const startedAt = new Date();
  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId: quiz.id,
      userId: user.id,
      startedAt,
      expiresAt: new Date(
        startedAt.getTime() + quiz.durationMinutes * 60 * 1000,
      ),
    },
    select: { id: true },
  });

  return { ok: true, attemptId: attempt.id };
}

export async function saveQuizAnswer(
  attemptId: string,
  questionId: string,
  selectedOption: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsedInput = saveAnswerSchema.safeParse({
    attemptId,
    questionId,
    selectedOption,
  });
  if (!parsedInput.success) {
    return { ok: false, error: "That answer could not be saved." };
  }

  const user = await requireRole("STUDENT");

  try {
    return await prisma.$transaction(
      async (transaction) => {
        const attempt = await transaction.quizAttempt.findFirst({
          where: {
            id: parsedInput.data.attemptId,
            userId: user.id,
            submittedAt: null,
            expiresAt: { gt: new Date() },
          },
          select: { quizId: true },
        });

        if (!attempt) {
          return {
            ok: false as const,
            error: "This attempt has ended. Your saved answers were kept.",
          };
        }

        const question = await transaction.quizQuestion.findFirst({
          where: {
            id: parsedInput.data.questionId,
            quizId: attempt.quizId,
          },
          select: { id: true },
        });

        if (!question) {
          return { ok: false as const, error: "This question is not available." };
        }

        await transaction.quizAttemptAnswer.upsert({
          where: {
            attemptId_questionId: {
              attemptId: parsedInput.data.attemptId,
              questionId: question.id,
            },
          },
          create: {
            attemptId: parsedInput.data.attemptId,
            questionId: question.id,
            selectedOption: parsedInput.data.selectedOption,
          },
          update: {
            selectedOption: parsedInput.data.selectedOption,
          },
        });

        return { ok: true as const };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15_000,
      },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return {
        ok: false,
        error: "Your answer could not be saved. Please try again.",
      };
    }

    throw error;
  }
}

export async function submitQuizAttempt(
  attemptId: string,
): Promise<ActionResult> {
  const parsedAttemptId = attemptIdSchema.safeParse(attemptId);
  if (!parsedAttemptId.success) {
    return { ok: false, error: "This quiz attempt could not be submitted." };
  }

  const user = await requireRole("STUDENT");
  let result: ActionResult;

  try {
    result = await prisma.$transaction(
      async (transaction) => {
        const attempt = await transaction.quizAttempt.findFirst({
          where: { id: parsedAttemptId.data, userId: user.id },
          select: {
            id: true,
            submittedAt: true,
            quiz: {
              select: {
                questions: {
                  select: {
                    id: true,
                    points: true,
                    correctOption: true,
                  },
                },
              },
            },
            answers: {
              select: {
                questionId: true,
                selectedOption: true,
              },
            },
          },
        });

        if (!attempt) {
          return { ok: false, error: "This quiz attempt was not found." };
        }

        if (attempt.submittedAt) {
          return { ok: true, attemptId: attempt.id };
        }

        const selectedAnswers = new Map(
          attempt.answers.map((answer) => [
            answer.questionId,
            answer.selectedOption,
          ]),
        );
        const score = attempt.quiz.questions.reduce(
          (total, question) =>
            total +
            (selectedAnswers.get(question.id) === question.correctOption
              ? question.points
              : 0),
          0,
        );
        const possibleScore = attempt.quiz.questions.reduce(
          (total, question) => total + question.points,
          0,
        );

        const updateResult = await transaction.quizAttempt.updateMany({
          where: {
            id: attempt.id,
            userId: user.id,
            submittedAt: null,
          },
          data: {
            submittedAt: new Date(),
            score,
            possibleScore,
          },
        });

        if (updateResult.count !== 1) {
          return {
            ok: false,
            error: "This quiz attempt has already been submitted.",
          };
        }

        for (const question of attempt.quiz.questions) {
          const selectedOption = selectedAnswers.get(question.id) ?? null;

          await transaction.quizAttemptAnswer.upsert({
            where: {
              attemptId_questionId: {
                attemptId: attempt.id,
                questionId: question.id,
              },
            },
            create: {
              attemptId: attempt.id,
              questionId: question.id,
              selectedOption,
              correctOption: question.correctOption,
              isCorrect: selectedOption === question.correctOption,
            },
            update: {
              selectedOption,
              correctOption: question.correctOption,
              isCorrect: selectedOption === question.correctOption,
            },
          });
        }

        return { ok: true, attemptId: attempt.id };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15_000,
      },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return {
        ok: false,
        error: "Your quiz could not be submitted. Please try again.",
      };
    }

    throw error;
  }

  if (result.ok) {
    revalidatePath("/student/dashboard");
    revalidatePath("/student/results");
    revalidatePath("/student/wrong-answers");
  }

  return result;
}
