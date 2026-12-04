import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import catalogue from "@/data/catalogue_campagnes_belgique.json";
import { requireOnboardingUser } from "@/lib/onboarding-auth";
import { getPublishedCampaigns } from "@/lib/published-campaigns";
import {
  summarizeClaimedGains,
  type CampaignProgressItem,
  type CampaignProgressSummary,
} from "@/lib/campaign-progress";
import type { Campaign } from "@/lib/types";

const publishedLogoBySlug = new Map(
  getPublishedCampaigns(catalogue.campagnes as Campaign[]).map((campaign) => [campaign.slug, campaign.logo_url]),
);

const progressRowsSchema = z.array(z.object({
  campaign_id: z.string(),
  status: z.enum(["en_cours", "terminee"]),
  amount_claimed_eur: z.number().nullable(),
  started_at: z.string().nullable(),
  completed_at: z.string().nullable(),
}));

const campaignRowsSchema = z.array(z.object({
  id: z.string(),
  slug: z.string(),
  entreprise: z.string(),
  logo_url: z.string().nullable(),
}));

const updateSchema = z.object({
  slug: z.string().min(1).max(120),
  status: z.enum(["en_cours", "terminee"]),
});

async function loadUserProgress(
  supabase: ReturnType<typeof import("@/lib/supabase-server").getSupabaseServer>,
  userId: string,
): Promise<CampaignProgressSummary | null> {
  const { data: rows, error } = await supabase
    .from("user_campaign_status")
    .select("campaign_id, status, amount_claimed_eur, started_at, completed_at")
    .eq("user_id", userId)
    .eq("hidden", false)
    .in("status", ["en_cours", "terminee"])
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Chargement du suivi des offres impossible:", error.message);
    return null;
  }

  const parsedRows = progressRowsSchema.safeParse(rows ?? []);
  if (!parsedRows.success) {
    console.error("Format de suivi d'offre invalide:", parsedRows.error.message);
    return null;
  }

  const campaignIds = [...new Set(parsedRows.data.map((row) => row.campaign_id))];
  if (campaignIds.length === 0) {
    return { items: [], ...summarizeClaimedGains([]) };
  }

  const { data: campaigns, error: campaignsError } = await supabase
    .from("campaigns")
    .select("id, slug, entreprise, logo_url")
    .in("id", campaignIds);
  if (campaignsError) {
    console.error("Chargement des campagnes suivies impossible:", campaignsError.message);
    return null;
  }

  const parsedCampaigns = campaignRowsSchema.safeParse(campaigns ?? []);
  if (!parsedCampaigns.success) {
    console.error("Format de campagne suivie invalide:", parsedCampaigns.error.message);
    return null;
  }

  const campaignsById = new Map(parsedCampaigns.data.map((campaign) => [campaign.id, campaign]));
  const items: CampaignProgressItem[] = [];
  for (const row of parsedRows.data) {
    const campaign = campaignsById.get(row.campaign_id);
    if (!campaign) {
      console.error(`Campagne suivie introuvable en base: ${row.campaign_id}`);
      return null;
    }

    items.push({
      slug: campaign.slug,
      company: campaign.entreprise,
      logoUrl: campaign.logo_url?.startsWith("/logos/")
        ? campaign.logo_url
        : publishedLogoBySlug.get(campaign.slug) ?? null,
      status: row.status,
      amountClaimed: row.amount_claimed_eur,
      startedAt: row.started_at,
      completedAt: row.completed_at,
    });
  }

  return { items, ...summarizeClaimedGains(items) };
}

export async function GET(request: NextRequest) {
  const access = await requireOnboardingUser(request);
  if ("response" in access) return access.response;

  const progress = await loadUserProgress(access.supabase, access.userId);
  if (!progress) {
    return NextResponse.json({ error: "Impossible de charger le suivi de vos offres." }, { status: 500 });
  }
  return NextResponse.json(progress, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  const access = await requireOnboardingUser(request);
  if ("response" in access) return access.response;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "La mise à jour de l'offre n'est pas valide." }, { status: 400 });
  }

  const { data: campaign, error: campaignError } = await access.supabase
    .from("campaigns")
    .select("id, gain_net_eur, statut_publication")
    .eq("slug", parsed.data.slug)
    .maybeSingle();
  if (campaignError) {
    console.error("Chargement de l'offre à mettre à jour impossible:", campaignError.message);
    return NextResponse.json({ error: "Impossible de mettre à jour cette offre." }, { status: 500 });
  }
  if (!campaign) {
    return NextResponse.json({ error: "Cette offre n'est plus disponible." }, { status: 404 });
  }

  const { data: existing, error: existingError } = await access.supabase
    .from("user_campaign_status")
    .select("started_at")
    .eq("user_id", access.userId)
    .eq("campaign_id", campaign.id)
    .maybeSingle();
  if (existingError) {
    console.error("Chargement de l'état de l'offre impossible:", existingError.message);
    return NextResponse.json({ error: "Impossible de mettre à jour cette offre." }, { status: 500 });
  }
  if (campaign.statut_publication !== "publiee" && !existing) {
    return NextResponse.json({ error: "Cette offre n'est plus disponible." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const isComplete = parsed.data.status === "terminee";
  const { error: updateError } = await access.supabase
    .from("user_campaign_status")
    .upsert({
      user_id: access.userId,
      campaign_id: campaign.id,
      status: parsed.data.status,
      started_at: existing?.started_at ?? now,
      completed_at: isComplete ? now : null,
      amount_claimed_eur: isComplete ? campaign.gain_net_eur : null,
      updated_at: now,
    }, { onConflict: "user_id,campaign_id" });
  if (updateError) {
    console.error("Mise à jour de l'état de l'offre impossible:", updateError.message);
    return NextResponse.json({ error: "Impossible d'enregistrer l'état de cette offre." }, { status: 500 });
  }

  const progress = await loadUserProgress(access.supabase, access.userId);
  if (!progress) {
    return NextResponse.json({ error: "L'offre a été mise à jour, mais le suivi n'a pas pu être rechargé." }, { status: 500 });
  }
  return NextResponse.json(progress, { headers: { "Cache-Control": "no-store" } });
}
