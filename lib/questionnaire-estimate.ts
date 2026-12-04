import { computeEligibility, type EligibilityCampaign, type UserProfile } from "./eligibility";
import { estimate } from "./finance";
import {
  getVisibleQuestions,
  QUESTION_BY_ID,
  selectedValues,
  type AnswerMap,
} from "./questionnaire";
import { sortCampaignsByNetGain } from "./published-campaigns";

export interface QuestionnaireEstimate {
  eligibleCount: number;
  publishedCount: number;
  gainNet: number | null;
  avanceTotale: number | null;
  delaiMaximum: number | null;
  provisional: boolean;
  eligibleCampaignIds: string[];
}

export function calculateQuestionnaireEstimate(
  answers: AnswerMap,
  campaigns: EligibilityCampaign[],
  now = new Date(),
): QuestionnaireEstimate {
  const devices = selectedValues(answers.q7).filter((value) =>
    value !== "none" && value !== "unknown",
  );
  const existingAccounts = ["q8", "q9", "q10", "q11", "q12", "q18", "q19"]
    .flatMap((questionId) => selectedValues(answers[questionId]))
    .filter((value) => value !== "none" && value !== "unknown");
  const selectedCategories = selectedValues(answers.q14);
  const allCategories = (QUESTION_BY_ID.get("q14")?.options ?? [])
    .filter((option) => !option.disabled && option.value !== "none" && option.value !== "unknown")
    .map((option) => option.value);
  const profile: UserProfile = {
    birthDate: typeof answers.q1 === "string" ? answers.q1 : undefined,
    adultConfirmed: answers.q21 === "true",
    country: answers.q21 === "true" ? "BE" : typeof answers.q2 === "string" ? answers.q2 : undefined,
    budget: answers.q3 === undefined || answers.q3 === "99999" ? undefined : Number(answers.q3),
    maxWaitDays: answers.q4 === undefined || answers.q4 === "anytime" ? undefined : Number(answers.q4),
    zeroEuroMode: answers.q3 === "0",
    categories: selectedCategories.includes("unknown") ? allCategories : selectedCategories,
    devices: devices.length ? devices : undefined,
    existingAccounts,
    householdExcluded: answers.q13 === "Oui",
    answers: { cryptoOptIn: answers.q15 === "true" },
  };
  const eligible = computeEligibility(profile, campaigns, now).eligible;
  const orderedEligible = sortCampaignsByNetGain(eligible);
  const totals = eligible.length ? estimate(eligible) : null;
  const hasKnownNet = eligible.some((campaign) => campaign.gain_net_eur !== null);
  const visibleDetails = getVisibleQuestions("details", answers);
  const missingDetails = visibleDetails.some((question) =>
    question.required && answers[question.id] === undefined,
  ) || selectedCategories.includes("unknown");
  const unknownAnswers = Object.entries(answers).some(([questionId, value]) =>
    !(questionId === "q14" && selectedValues(value).includes("unknown")) &&
    selectedValues(value).includes("unknown"),
  );

  return {
    eligibleCount: eligible.length,
    publishedCount: campaigns.length,
    gainNet: totals && hasKnownNet ? totals.gainNet : null,
    avanceTotale: totals ? totals.avanceMaximum : null,
    delaiMaximum: totals ? totals.delaiMaximum : null,
    provisional: missingDetails || unknownAnswers,
    eligibleCampaignIds: orderedEligible.map((campaign) => campaign.id),
  };
}
