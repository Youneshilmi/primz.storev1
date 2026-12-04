import { z } from "zod";

const campaignProgressItemSchema = z.object({
  slug: z.string(),
  company: z.string(),
  logoUrl: z.string().nullable(),
  status: z.enum(["en_cours", "terminee"]),
  amountClaimed: z.number().nullable(),
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
});

export const campaignProgressResponseSchema = z.object({
  items: z.array(campaignProgressItemSchema),
  totalClaimed: z.number().finite(),
  unconfirmedCompletedCount: z.number().int().nonnegative(),
});

export type CampaignProgressItem = z.infer<typeof campaignProgressItemSchema>;
export type CampaignProgressSummary = z.infer<typeof campaignProgressResponseSchema>;

export function summarizeClaimedGains(items: CampaignProgressItem[]) {
  const completed = items.filter((item) => item.status === "terminee");
  return {
    totalClaimed: completed.reduce((total, item) => total + (item.amountClaimed ?? 0), 0),
    unconfirmedCompletedCount: completed.filter((item) => item.amountClaimed === null).length,
  };
}

export async function loadCampaignProgress(): Promise<CampaignProgressSummary> {
  const response = await fetch("/api/campaign-progress");
  const payload: unknown = await response.json();
  if (!response.ok) {
    throw new Error(
      typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
        ? payload.error
        : "Impossible de charger le suivi de vos offres.",
    );
  }

  const parsed = campaignProgressResponseSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Le suivi de vos offres est invalide.");
  return parsed.data;
}
