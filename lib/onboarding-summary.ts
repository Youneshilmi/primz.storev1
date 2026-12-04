import { z } from "zod";
import type { AnswerMap } from "@/lib/questionnaire";
import type { QuestionnaireEstimate } from "@/lib/questionnaire-estimate";
export type { QuestionnaireEstimate } from "@/lib/questionnaire-estimate";

export interface MatchedCampaignSummary {
  id: string;
  slug: string;
  logoUrl: string | null;
  name: string;
  company: string;
  category: string;
  netGain: number | null;
  upfrontBudget: number;
  activeMinutes: number | null;
  payoutBadge: string | null;
  payoutMinDays: number | null;
  payoutMaxDays: number | null;
  withdrawalThreshold: number | null;
}

export type OnboardingSummary =
  | { type: "unauthenticated" }
  | { type: "incomplete"; answers: AnswerMap }
  | {
      type: "ready";
      answers: AnswerMap;
      estimate: QuestionnaireEstimate;
      campaigns: MatchedCampaignSummary[];
    };

const answersResponseSchema = z.object({
  answers: z.record(
    z.string(),
    z.union([z.string(), z.number(), z.array(z.string())]),
  ),
  complete: z.boolean(),
});

export const estimateResponseSchema = z.object({
  estimate: z.object({
    eligibleCount: z.number(),
    publishedCount: z.number(),
    gainNet: z.number().nullable(),
    avanceTotale: z.number().nullable(),
    delaiMaximum: z.number().nullable(),
    provisional: z.boolean(),
    eligibleCampaignIds: z.array(z.string()),
  }),
  campaigns: z.array(z.object({
    id: z.string(),
    slug: z.string(),
    logoUrl: z.string().nullable(),
    name: z.string(),
    company: z.string(),
    category: z.string(),
    netGain: z.number().nullable(),
    upfrontBudget: z.number(),
    activeMinutes: z.number().nullable(),
    payoutBadge: z.string().nullable(),
    payoutMinDays: z.number().nullable(),
    payoutMaxDays: z.number().nullable(),
    withdrawalThreshold: z.number().nullable(),
  })),
});

export async function loadOnboardingSummary(): Promise<OnboardingSummary> {
  const answersResponse = await fetch("/api/onboarding/answers");
  if (answersResponse.status === 401) return { type: "unauthenticated" };
  const answersPayload = await answersResponse.json();
  if (!answersResponse.ok) {
    throw new Error(
      typeof answersPayload.error === "string"
        ? answersPayload.error
        : "Impossible de charger votre profil.",
    );
  }

  const parsedAnswers = answersResponseSchema.safeParse(answersPayload);
  if (!parsedAnswers.success) throw new Error("Les réponses du profil sont invalides.");
  if (!parsedAnswers.data.complete) {
    return { type: "incomplete", answers: parsedAnswers.data.answers };
  }

  const estimateResponse = await fetch("/api/onboarding/estimate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers: parsedAnswers.data.answers }),
  });
  const estimatePayload = await estimateResponse.json();
  if (!estimateResponse.ok) {
    throw new Error(
      typeof estimatePayload.error === "string"
        ? estimatePayload.error
        : "Impossible de calculer votre estimation.",
    );
  }

  const parsedEstimate = estimateResponseSchema.safeParse(estimatePayload);
  if (!parsedEstimate.success) throw new Error("Le résultat du profil est invalide.");

  return {
    type: "ready",
    answers: parsedAnswers.data.answers,
    ...parsedEstimate.data,
  };
}
