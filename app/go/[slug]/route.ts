import { NextRequest, NextResponse } from "next/server";
import catalogue from "@/data/catalogue_campagnes_belgique.json";
import { requireOnboardingUser } from "@/lib/onboarding-auth";
import { getPublishedCampaigns } from "@/lib/published-campaigns";
import type { Campaign } from "@/lib/types";

export async function POST(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const campaign = getPublishedCampaigns(catalogue.campagnes as Campaign[]).find((item) => item.slug === slug);
  if (!campaign) return NextResponse.json({ error: "Campagne introuvable." }, { status: 404 });
  if (!campaign.lien_affiliation) {
    return NextResponse.json({ error: "Lien d'affiliation non configuré." }, { status: 409 });
  }

  let partnerUrl: URL;
  try {
    partnerUrl = new URL(campaign.lien_affiliation);
  } catch {
    console.error(`Lien d'affiliation invalide pour la campagne ${campaign.slug}.`);
    return NextResponse.json({ error: "Le lien partenaire est invalide." }, { status: 500 });
  }
  if (partnerUrl.protocol !== "https:" && partnerUrl.protocol !== "http:") {
    console.error(`Protocole de lien d'affiliation invalide pour la campagne ${campaign.slug}.`);
    return NextResponse.json({ error: "Le lien partenaire est invalide." }, { status: 500 });
  }

  const access = await requireOnboardingUser(request);
  if ("response" in access) return access.response;

  const { data: campaignRow, error: campaignError } = await access.supabase
    .from("campaigns")
    .select("id")
    .eq("slug", slug)
    .eq("statut_publication", "publiee")
    .maybeSingle();
  if (campaignError) {
    console.error("Chargement de la campagne à démarrer impossible:", campaignError.message);
    return NextResponse.json({ error: "Impossible de démarrer cette offre." }, { status: 500 });
  }
  if (!campaignRow) {
    return NextResponse.json({ error: "Cette offre n'est plus disponible." }, { status: 404 });
  }

  const { data: existing, error: existingError } = await access.supabase
    .from("user_campaign_status")
    .select("status, started_at")
    .eq("user_id", access.userId)
    .eq("campaign_id", campaignRow.id)
    .maybeSingle();
  if (existingError) {
    console.error("Chargement du suivi de l'offre impossible:", existingError.message);
    return NextResponse.json({ error: "Impossible de démarrer cette offre." }, { status: 500 });
  }

  if (existing?.status !== "terminee") {
    const now = new Date().toISOString();
    const { error: progressError } = await access.supabase
      .from("user_campaign_status")
      .upsert({
        user_id: access.userId,
        campaign_id: campaignRow.id,
        status: "en_cours",
        started_at: existing?.started_at ?? now,
        completed_at: null,
        amount_claimed_eur: null,
        updated_at: now,
      }, { onConflict: "user_id,campaign_id" });
    if (progressError) {
      console.error("Enregistrement du démarrage de l'offre impossible:", progressError.message);
      return NextResponse.json({ error: "Impossible d'enregistrer le démarrage de cette offre." }, { status: 500 });
    }
  }

  return NextResponse.redirect(partnerUrl, { status: 303 });
}
