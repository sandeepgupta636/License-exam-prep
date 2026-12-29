export const answerOptions = ["A", "B", "C", "D"] as const;

export type AnswerOption = (typeof answerOptions)[number];

export type QuizQuestionView = {
  id: string;
  number: number;
  prompt: string;
  options: Record<AnswerOption, string>;
  selectedOption: AnswerOption | null;
};

export function toQuizQuestionView(question: {
  id: string;
  number: number;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  selectedOption?: AnswerOption | null;
}): QuizQuestionView {
  return {
    id: question.id,
    number: question.number,
    prompt: question.prompt,
    options: {
      A: question.optionA,
      B: question.optionB,
      C: question.optionC,
      D: question.optionD,
    },
    selectedOption: question.selectedOption ?? null,
  };
}
