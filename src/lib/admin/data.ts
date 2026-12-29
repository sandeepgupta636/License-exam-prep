import "server-only";

import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";

export async function getAdminDashboardData() {
  await io();
  await requireRole("ADMIN");

  const [
    students,
    admins,
    quizzes,
    publishedQuizzes,
    questions,
    attempts,
    scores,
    recentAttempts,
  ] = await prisma.$transaction([
    prisma.user.count({ where: { role: Role.STUDENT } }),
    prisma.user.count({ where: { role: Role.ADMIN } }),
    prisma.quiz.count(),
    prisma.quiz.count({ where: { isPublished: true } }),
    prisma.quizQuestion.count(),
    prisma.quizAttempt.count({ where: { submittedAt: { not: null } } }),
    prisma.quizAttempt.aggregate({
      where: { submittedAt: { not: null } },
      _sum: { score: true, possibleScore: true },
    }),
    prisma.quizAttempt.findMany({
      where: { submittedAt: { not: null } },
      orderBy: { submittedAt: "desc" },
      take: 8,
      select: {
        id: true,
        score: true,
        possibleScore: true,
        submittedAt: true,
        user: { select: { name: true, email: true } },
        quiz: { select: { title: true } },
      },
    }),
  ]);

  const totalScore = scores._sum.score ?? 0;
  const possibleScore = scores._sum.possibleScore ?? 0;

  return {
    students,
    admins,
    quizzes,
    publishedQuizzes,
    questions,
    attempts,
    averagePercent:
      possibleScore > 0 ? Math.round((totalScore / possibleScore) * 100) : null,
    recentAttempts,
  };
}

export async function getAdminQuizzes() {
  await io();
  await requireRole("ADMIN");

  return prisma.quiz.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      slug: true,
      isPublished: true,
      durationMinutes: true,
      totalMarks: true,
      updatedAt: true,
      _count: {
        select: {
          questions: true,
          attempts: true,
        },
      },
    },
  });
}

export async function getAdminQuiz(quizId: string) {
  await io();
  await requireRole("ADMIN");

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      sourceDisclaimer: true,
      durationMinutes: true,
      totalMarks: true,
      isPublished: true,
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
          correctOption: true,
          points: true,
          needsReview: true,
          reviewNote: true,
        },
      },
      _count: { select: { attempts: true } },
    },
  });

  if (!quiz) {
    notFound();
  }

  return quiz;
}

export async function getAdminUsers() {
  await io();
  await requireRole("ADMIN");

  return prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { quizAttempts: true } },
    },
  });
}

export async function getAdminResults() {
  await io();
  await requireRole("ADMIN");

  const attempts = await prisma.quizAttempt.findMany({
    orderBy: { startedAt: "desc" },
    take: 100,
    select: {
      id: true,
      startedAt: true,
      expiresAt: true,
      submittedAt: true,
      score: true,
      possibleScore: true,
      user: { select: { name: true, email: true } },
      quiz: { select: { title: true } },
    },
  });

  const now = Date.now();
  return attempts.map((attempt) => ({
    ...attempt,
    status: attempt.submittedAt
      ? ("Submitted" as const)
      : attempt.expiresAt.getTime() <= now
        ? ("Expired" as const)
        : ("In progress" as const),
  }));
}
