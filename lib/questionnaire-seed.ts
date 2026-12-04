import { QUESTIONNAIRE_QUESTIONS } from "./questionnaire";

export function getQuestionnaireSeedData() {
  const questions = QUESTIONNAIRE_QUESTIONS.map((question, index) => ({
    id: question.id,
    section: question.section,
    label: question.label,
    type: question.type === "consent" ? "choice" : question.type,
    sort_order: index + 1,
    is_active: true,
    show_if: question.showWhen
      ? { questionId: question.showWhen.questionId, includes: question.showWhen.includes }
      : question.showWhenAny
        ? { questionId: question.showWhenAny.questionId, includesAny: question.showWhenAny.includes }
        : {},
  }));
  const options = QUESTIONNAIRE_QUESTIONS.flatMap((question) =>
    (question.options ?? []).map((option, index) => ({
      id: `${question.id}-${option.value.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      question_id: question.id,
      label: option.label,
      value: option.value,
      sort_order: index + 1,
    })),
  );
  return { questions, options };
}
