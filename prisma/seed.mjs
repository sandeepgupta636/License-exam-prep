import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { PrismaClient } from "@prisma/client";

nextEnv.loadEnvConfig(process.cwd());

const prisma = new PrismaClient();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const questionBankPath = path.join(
  currentDirectory,
  "question-bank",
  "nec-computer-engineering-model-questions.json",
);
const questionBank = JSON.parse(fs.readFileSync(questionBankPath, "utf8"));

function toQuestionData(question) {
  return {
    number: question.number,
    prompt: question.prompt,
    optionA: question.options.A,
    optionB: question.options.B,
    optionC: question.options.C,
    optionD: question.options.D,
    correctOption: question.correctOption,
    points: 1,
    needsReview: question.needsReview,
    reviewNote: question.reviewNote,
  };
}

async function seedQuestionBank() {
  if (
    questionBank.questions.length !== 100 ||
    questionBank.totalMarks !== 100 ||
    questionBank.durationMinutes !== 120
  ) {
    throw new Error("The NEC Computer Engineering question bank is incomplete.");
  }

  await prisma.$transaction(
    async (transaction) => {
      const quiz = await transaction.quiz.upsert({
        where: { slug: questionBank.slug },
        create: {
          slug: questionBank.slug,
          title: questionBank.title,
          description: questionBank.description,
          sourceDisclaimer: questionBank.sourceDisclaimer,
          durationMinutes: questionBank.durationMinutes,
          totalMarks: questionBank.totalMarks,
          isPublished: true,
        },
        update: {
          title: questionBank.title,
          description: questionBank.description,
          sourceDisclaimer: questionBank.sourceDisclaimer,
          durationMinutes: questionBank.durationMinutes,
          totalMarks: questionBank.totalMarks,
          isPublished: true,
        },
      });

      for (const question of questionBank.questions) {
        const questionData = toQuestionData(question);

        await transaction.quizQuestion.upsert({
          where: {
            quizId_number: {
              quizId: quiz.id,
              number: question.number,
            },
          },
          create: {
            quizId: quiz.id,
            ...questionData,
          },
          update: questionData,
        });
      }

      await transaction.quizQuestion.deleteMany({
        where: {
          quizId: quiz.id,
          number: { notIn: questionBank.questions.map(({ number }) => number) },
        },
      });
    },
    { timeout: 30_000 },
  );

  console.log(
    `Seeded ${questionBank.questions.length} questions in "${questionBank.title}".`,
  );
}

seedQuestionBank()
  .catch((error) => {
    console.error("Failed to seed the NEC Computer Engineering question bank.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
