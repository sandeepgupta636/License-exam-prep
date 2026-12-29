import "server-only";

import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { toQuizQuestionView } from "./types";

export async function getPublishedQuizzes() {
  await io();
  await requireRole("STUDENT");

  return prisma.quiz.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "asc" },
    select: {
      slug: true,
      title: true,
      description: true,
      durationMinutes: true,
      totalMarks: true,
      _count: { select: { questions: true } },
    },
  });
}

export async function getPublishedQuiz(slug: string) {
  await io();
  await requireRole("STUDENT");

  const quiz = await prisma.quiz.findFirst({
    where: { slug, isPublished: true },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      sourceDisclaimer: true,
      durationMinutes: true,
      totalMarks: true,
      _count: { select: { questions: true } },
    },
  });

  if (!quiz) {
    notFound();
  }

  return {
    ...quiz,
    questionCount: quiz._count.questions,
  };
}

export async function getAttemptForCurrentStudent(attemptId: string) {
  await io();
  const user = await requireRole("STUDENT");

  const attempt = await prisma.quizAttempt.findFirst({
    where: { id: attemptId, userId: user.id },
    select: {
      id: true,
      expiresAt: true,
      submittedAt: true,
      quiz: {
        select: {
          title: true,
          sourceDisclaimer: true,
          questions: {
            orderBy: { number: "asc" },
            select: {
              id: true,
              number: true,
              prompt: true,
              optionA: true,
              optionB: true,
              optionC: true,
              optionD: true,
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
    notFound();
  }

  if (attempt.submittedAt) {
    redirect(`/student/results/${attempt.id}`);
  }

  const selectedAnswers = new Map(
    attempt.answers.map((answer) => [answer.questionId, answer.selectedOption]),
  );

  return {
    id: attempt.id,
    expiresAt: attempt.expiresAt.toISOString(),
    title: attempt.quiz.title,
    sourceDisclaimer: attempt.quiz.sourceDisclaimer,
    questions: attempt.quiz.questions.map((question) =>
      toQuizQuestionView({
        ...question,
        selectedOption: selectedAnswers.get(question.id),
      }),
    ),
  };
}

export async function getAttemptResultForCurrentStudent(attemptId: string) {
  await io();
  const user = await requireRole("STUDENT");

  const attempt = await prisma.quizAttempt.findFirst({
    where: { id: attemptId, userId: user.id },
    select: {
      id: true,
      startedAt: true,
      submittedAt: true,
      score: true,
      possibleScore: true,
      quiz: {
        select: {
          title: true,
          sourceDisclaimer: true,
        },
      },
      answers: {
        orderBy: { question: { number: "asc" } },
        select: {
          selectedOption: true,
          correctOption: true,
          isCorrect: true,
          question: {
            select: {
              number: true,
              prompt: true,
              optionA: true,
              optionB: true,
              optionC: true,
              optionD: true,
              needsReview: true,
              reviewNote: true,
            },
          },
        },
      },
    },
  });

  if (!attempt) {
    notFound();
  }

  if (!attempt.submittedAt) {
    redirect(`/student/quizzes/attempt/${attempt.id}`);
  }

  return attempt;
}

export async function getQuizResultsForCurrentStudent() {
  await io();
  const user = await requireRole("STUDENT");

  return prisma.quizAttempt.findMany({
    where: { userId: user.id, submittedAt: { not: null } },
    orderBy: { submittedAt: "desc" },
    take: 100,
    select: {
      id: true,
      score: true,
      possibleScore: true,
      submittedAt: true,
      quiz: { select: { title: true } },
    },
  });
}

export async function getWrongAnswersForCurrentStudent() {
  await io();
  const user = await requireRole("STUDENT");

  return prisma.quizAttemptAnswer.findMany({
    where: {
      isCorrect: false,
      attempt: {
        is: {
          userId: user.id,
          submittedAt: { not: null },
        },
      },
    },
    take: 100,
    select: {
      selectedOption: true,
      correctOption: true,
      question: {
        select: {
          number: true,
          prompt: true,
          optionA: true,
          optionB: true,
          optionC: true,
          optionD: true,
          needsReview: true,
          reviewNote: true,
        },
      },
      attempt: {
        select: {
          id: true,
          submittedAt: true,
          quiz: { select: { title: true } },
        },
      },
    },
  });
}

export async function getDashboardQuizOverview() {
  await io();
  const user = await requireRole("STUDENT");
  const completedAttempts = {
    userId: user.id,
    submittedAt: { not: null },
  };

  const [aggregate, recentAttempts] = await prisma.$transaction([
    prisma.quizAttempt.aggregate({
      where: completedAttempts,
      _count: { _all: true },
      _sum: { score: true, possibleScore: true },
    }),
    prisma.quizAttempt.findMany({
      where: completedAttempts,
      orderBy: { submittedAt: "desc" },
      take: 3,
      select: {
        id: true,
        score: true,
        possibleScore: true,
        submittedAt: true,
        quiz: { select: { title: true } },
      },
    }),
  ]);

  const totalScore = aggregate._sum.score ?? 0;
  const possibleScore = aggregate._sum.possibleScore ?? 0;

  return {
    completedCount: aggregate._count._all,
    averagePercent:
      possibleScore > 0 ? Math.round((totalScore / possibleScore) * 100) : null,
    recentAttempts,
  };
}
