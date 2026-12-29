"use server";

import { Prisma, Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { answerOptions } from "@/lib/quiz/types";
import type { AdminFormState } from "./types";

const quizIdSchema = z.string().min(1).max(64);
const quizSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  description: z.string().trim().min(10).max(2000),
  sourceDisclaimer: z.string().trim().min(5).max(1000),
  durationMinutes: z.coerce.number().int().min(1).max(480),
  isPublished: z.enum(["true", "false"]).transform((value) => value === "true"),
});
const questionSchema = z.object({
  prompt: z.string().trim().min(3).max(3000),
  optionA: z.string().trim().min(1).max(1000),
  optionB: z.string().trim().min(1).max(1000),
  optionC: z.string().trim().min(1).max(1000),
  optionD: z.string().trim().min(1).max(1000),
  correctOption: z.enum(answerOptions),
  points: z.coerce.number().int().min(1).max(100),
  needsReview: z.enum(["true", "false"]).transform((value) => value === "true"),
  reviewNote: z.string().trim().max(1000),
});

function formError(message: string): AdminFormState {
  return { kind: "error", message };
}

function formSuccess(message: string): AdminFormState {
  return { kind: "success", message };
}

function isPrismaError(error: unknown, code: string): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}

function questionData(
  parsed: z.infer<typeof questionSchema>,
): Omit<z.infer<typeof questionSchema>, "needsReview" | "reviewNote"> & {
  needsReview: boolean;
  reviewNote: string | null;
} {
  return {
    ...parsed,
    reviewNote: parsed.reviewNote || null,
  };
}

export async function createQuiz(
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("ADMIN");
  const parsed = quizSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    sourceDisclaimer: formData.get("sourceDisclaimer"),
    durationMinutes: formData.get("durationMinutes"),
    isPublished: "false",
  });

  if (!parsed.success) {
    return formError(parsed.error.issues[0]?.message ?? "Check the quiz details.");
  }

  try {
    const quiz = await prisma.quiz.create({
      data: {
        ...parsed.data,
        totalMarks: 0,
      },
      select: { id: true },
    });

    revalidatePath("/admin/quizzes");
    redirect(`/admin/quizzes/${quiz.id}`);
  } catch (error) {
    if (isPrismaError(error, "P2002")) {
      return formError("That quiz URL is already in use.");
    }

    throw error;
  }
}

export async function updateQuizMetadata(
  quizId: string,
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("ADMIN");
  const parsedId = quizIdSchema.safeParse(quizId);
  const parsed = quizSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    sourceDisclaimer: formData.get("sourceDisclaimer"),
    durationMinutes: formData.get("durationMinutes"),
    isPublished: formData.get("isPublished"),
  });

  if (!parsedId.success || !parsed.success) {
    return formError(
      parsed.success
        ? "The quiz could not be identified."
        : (parsed.error.issues[0]?.message ?? "Check the quiz details."),
    );
  }

  try {
    const publishedWithoutQuestions = await prisma.$transaction(
      async (transaction) => {
        if (
          parsed.data.isPublished &&
          !(await transaction.quizQuestion.count({
            where: { quizId: parsedId.data },
          }))
        ) {
          return true;
        }

        await transaction.quiz.update({
          where: { id: parsedId.data },
          data: parsed.data,
        });
        return false;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (publishedWithoutQuestions) {
      return formError("Add at least one question before publishing this quiz.");
    }
  } catch (error) {
    if (isPrismaError(error, "P2002")) {
      return formError("That quiz URL is already in use.");
    }
    if (isPrismaError(error, "P2025")) {
      return formError("This quiz no longer exists.");
    }
    if (isPrismaError(error, "P2034")) {
      return formError("Another quiz update overlapped this one. Please retry.");
    }

    throw error;
  }

  revalidatePath("/admin/quizzes");
  revalidatePath(`/admin/quizzes/${parsedId.data}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/student/quizzes");
  return formSuccess("Quiz settings saved.");
}

export async function createQuestion(
  quizId: string,
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("ADMIN");
  const parsedId = quizIdSchema.safeParse(quizId);
  const parsed = questionSchema.safeParse({
    prompt: formData.get("prompt"),
    optionA: formData.get("optionA"),
    optionB: formData.get("optionB"),
    optionC: formData.get("optionC"),
    optionD: formData.get("optionD"),
    correctOption: formData.get("correctOption"),
    points: formData.get("points"),
    needsReview: formData.get("needsReview"),
    reviewNote: formData.get("reviewNote") ?? "",
  });

  if (!parsedId.success || !parsed.success) {
    return formError(
      parsed.success
        ? "The quiz could not be identified."
        : (parsed.error.issues[0]?.message ?? "Check the question details."),
    );
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        const quiz = await transaction.quiz.findUnique({
          where: { id: parsedId.data },
          select: { id: true },
        });
        if (!quiz) {
          return "This quiz no longer exists.";
        }

        if (await transaction.quizAttempt.count({ where: { quizId: quiz.id } })) {
          return "Questions are locked after a quiz attempt has started. Create a new quiz version to change its question bank.";
        }

        const lastQuestion = await transaction.quizQuestion.findFirst({
          where: { quizId: quiz.id },
          orderBy: { number: "desc" },
          select: { number: true },
        });
        const question = questionData(parsed.data);

        await transaction.quizQuestion.create({
          data: {
            quizId: quiz.id,
            number: (lastQuestion?.number ?? 0) + 1,
            ...question,
          },
        });

        const marks = await transaction.quizQuestion.aggregate({
          where: { quizId: quiz.id },
          _sum: { points: true },
        });
        await transaction.quiz.update({
          where: { id: quiz.id },
          data: { totalMarks: marks._sum.points ?? 0 },
        });

        return null;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15_000,
      },
    );

    if (result) {
      return formError(result);
    }
  } catch (error) {
    if (isPrismaError(error, "P2034")) {
      return formError("Another quiz update overlapped this one. Please retry.");
    }
    throw error;
  }

  revalidatePath(`/admin/quizzes/${parsedId.data}`);
  revalidatePath("/admin/quizzes");
  return formSuccess("Question added.");
}

export async function updateQuestion(
  quizId: string,
  questionId: string,
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("ADMIN");
  const parsedIds = z
    .object({ quizId: quizIdSchema, questionId: quizIdSchema })
    .safeParse({ quizId, questionId });
  const parsed = questionSchema.safeParse({
    prompt: formData.get("prompt"),
    optionA: formData.get("optionA"),
    optionB: formData.get("optionB"),
    optionC: formData.get("optionC"),
    optionD: formData.get("optionD"),
    correctOption: formData.get("correctOption"),
    points: formData.get("points"),
    needsReview: formData.get("needsReview"),
    reviewNote: formData.get("reviewNote") ?? "",
  });

  if (!parsedIds.success || !parsed.success) {
    return formError(
      parsed.success
        ? "The question could not be identified."
        : (parsed.error.issues[0]?.message ?? "Check the question details."),
    );
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        if (
          await transaction.quizAttempt.count({
            where: { quizId: parsedIds.data.quizId },
          })
        ) {
          return "Questions are locked after a quiz attempt has started.";
        }

        const question = await transaction.quizQuestion.findFirst({
          where: {
            id: parsedIds.data.questionId,
            quizId: parsedIds.data.quizId,
          },
          select: { id: true },
        });
        if (!question) {
          return "This question no longer exists in the selected quiz.";
        }

        await transaction.quizQuestion.update({
          where: { id: question.id },
          data: questionData(parsed.data),
        });
        const marks = await transaction.quizQuestion.aggregate({
          where: { quizId: parsedIds.data.quizId },
          _sum: { points: true },
        });
        await transaction.quiz.update({
          where: { id: parsedIds.data.quizId },
          data: { totalMarks: marks._sum.points ?? 0 },
        });

        return null;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15_000,
      },
    );

    if (result) {
      return formError(result);
    }
  } catch (error) {
    if (isPrismaError(error, "P2034")) {
      return formError("Another quiz update overlapped this one. Please retry.");
    }
    throw error;
  }

  revalidatePath(`/admin/quizzes/${parsedIds.data.quizId}`);
  revalidatePath("/admin/quizzes");
  revalidatePath("/student/quizzes");
  return formSuccess("Question updated.");
}

export async function deleteQuestion(
  quizId: string,
  questionId: string,
  _previousState: AdminFormState,
  _formData: FormData,
): Promise<AdminFormState> {
  void _previousState;
  void _formData;
  await requireRole("ADMIN");
  const parsedIds = z
    .object({ quizId: quizIdSchema, questionId: quizIdSchema })
    .safeParse({ quizId, questionId });
  if (!parsedIds.success) {
    return formError("The question could not be identified.");
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        if (
          await transaction.quizAttempt.count({
            where: { quizId: parsedIds.data.quizId },
          })
        ) {
          return "Questions cannot be removed after a quiz attempt has started.";
        }

        const question = await transaction.quizQuestion.findFirst({
          where: {
            id: parsedIds.data.questionId,
            quizId: parsedIds.data.quizId,
          },
          select: { id: true },
        });
        if (!question) {
          return "This question no longer exists in the selected quiz.";
        }

        await transaction.quizQuestion.delete({ where: { id: question.id } });
        const marks = await transaction.quizQuestion.aggregate({
          where: { quizId: parsedIds.data.quizId },
          _sum: { points: true },
        });
        await transaction.quiz.update({
          where: { id: parsedIds.data.quizId },
          data: { totalMarks: marks._sum.points ?? 0 },
        });

        return null;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15_000,
      },
    );

    if (result) {
      return formError(result);
    }
  } catch (error) {
    if (isPrismaError(error, "P2034")) {
      return formError("Another quiz update overlapped this one. Please retry.");
    }
    throw error;
  }

  revalidatePath(`/admin/quizzes/${parsedIds.data.quizId}`);
  revalidatePath("/admin/quizzes");
  return formSuccess("Question removed.");
}

export async function updateUserRole(
  userId: string,
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  void _previousState;
  const admin = await requireRole("ADMIN");
  const parsed = z
    .object({
      userId: quizIdSchema,
      role: z.enum([Role.STUDENT, Role.ADMIN]),
    })
    .safeParse({ userId, role: formData.get("role") });

  if (!parsed.success) {
    return formError("Choose a valid user role.");
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        const target = await transaction.user.findUnique({
          where: { id: parsed.data.userId },
          select: { id: true, role: true },
        });
        if (!target) {
          return "This account no longer exists.";
        }
        if (target.role === parsed.data.role) {
          return "No role change was needed.";
        }
        if (target.id === admin.id && parsed.data.role !== Role.ADMIN) {
          return "You cannot remove your own administrator access.";
        }
        if (target.role === Role.ADMIN && parsed.data.role === Role.STUDENT) {
          const adminCount = await transaction.user.count({
            where: { role: Role.ADMIN },
          });
          if (adminCount <= 1) {
            return "The last administrator account cannot be demoted.";
          }
        }

        await transaction.user.update({
          where: { id: parsed.data.userId },
          data: { role: parsed.data.role },
        });
        return null;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 15_000,
      },
    );

    if (result) {
      return formError(result);
    }
  } catch (error) {
    if (isPrismaError(error, "P2034")) {
      return formError("Another administrator update overlapped this one. Retry.");
    }
    throw error;
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin/dashboard");
  return formSuccess("User role updated.");
}
