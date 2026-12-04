import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import catalogue from "@/data/catalogue_campagnes_belgique.json";
import { calculateQuestionnaireEstimate } from "@/lib/questionnaire-estimate";
import { getSupabaseServer } from "@/lib/supabase-server";
import {
  calculateAge,
  QUESTION_BY_ID,
  getVisibleQuestions,
  selectedValues,
  validateAnswer,
  type AnswerMap,
  type QuestionnaireQuestion,
} from "@/lib/questionnaire";
import type { EligibilityCampaign } from "@/lib/eligibility";
import { getPublishedCampaigns } from "@/lib/published-campaigns";
import type { Campaign } from "@/lib/types";

const publishedCampaignBySlug = new Map(
  getPublishedCampaigns(catalogue.campagnes as Campaign[]).map((campaign) => [campaign.slug, campaign]),
);

function getPayoutDetails(slug: string, minimumDays: number | null, maximumDays: number | null) {
  const catalogueCampaign = publishedCampaignBySlug.get(slug);
  const hasInstantPayoutBadge = catalogueCampaign?.payout_badge === "Instantanée";
  return {
    badge: catalogueCampaign?.payout_badge ?? null,
    minimumDays: hasInstantPayoutBadge
      ? catalogueCampaign.delai_estime_jours_min
      : minimumDays,
    maximumDays: hasInstantPayoutBadge
      ? catalogueCampaign.delai_estime_jours_max
      : maximumDays,
  };
}

const answerValueSchema = z.union([
  z.string().max(1000),
  z.number().finite().min(0).max(1_000_000),
  z.array(z.string().max(1000)).max(30),
]);

const estimateSchema = z.object({
  answers: z.record(z.string(), answerValueSchema).refine((answers) => Object.keys(answers).length <= 30),
});

const campaignRowsSchema = z.array(z.object({
  id: z.string(),
  slug: z.string(),
  logo_url: z.string().nullable(),
  nom: z.string(),
  entreprise: z.string(),
  categorie: z.string(),
  statut_publication: z.string(),
  lien_affiliation: z.string().nullable(),
  date_debut: z.string().nullable(),
  date_fin: z.string().nullable(),
  quota_parrain_max: z.number().nullable(),
  quota_utilise: z.number().nullable(),
  pays_eligibles: z.array(z.string()).nullable(),
  age_min: z.number().nullable(),
  mise_de_depart_eur: z.number().nullable(),
  duree_active_minutes: z.number().nullable(),
  depenses_requises_eur: z.number().nullable(),
  code_parrainage: z.string().nullable(),
  foyer_exclu: z.boolean().nullable(),
  appareils: z.array(z.string()).nullable(),
  gain_brut_eur: z.number().nullable(),
  gain_net_eur: z.number().nullable(),
  mise_recuperable: z.string().nullable(),
  montant_recuperable_eur: z.number().nullable(),
  frais_eventuels_eur: z.number().nullable(),
  delai_estime_jours_min: z.number().nullable(),
  delai_estime_jours_max: z.number().nullable(),
}));

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 32_768) {
      return NextResponse.json({ error: "Les réponses envoyées sont trop volumineuses." }, { status: 413 });
    }
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }
  const parsed = estimateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Les réponses envoyées ne sont pas valides." }, { status: 400 });
  }

  const answers: AnswerMap = parsed.data.answers;
  if (answers.q17 !== "true") {
    return NextResponse.json({ error: "Votre accord est nécessaire pour calculer vos offres." }, { status: 403 });
  }
  const requiredDiscoveryQuestions = ["q17", "q14", "q3"]
    .map((questionId) => QUESTION_BY_ID.get(questionId))
    .filter((question): question is QuestionnaireQuestion => Boolean(question?.required));
  for (const question of requiredDiscoveryQuestions) {
    const validationError = validateAnswer(question, answers[question.id]);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  }
  const eligibilityConfirmation = QUESTION_BY_ID.get("q21");
  if (answers.q21 !== "true" && !(typeof answers.q1 === "string" && answers.q2 === "BE")) {
    return NextResponse.json({ error: "Confirmez que vous avez 18 ans ou plus et résidez en Belgique." }, { status: 400 });
  }
  if (answers.q21 !== undefined && eligibilityConfirmation) {
    const validationError = validateAnswer(eligibilityConfirmation, answers.q21);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  }
  const categories = selectedValues(answers.q14);
  if (categories.includes("crypto") || categories.includes("unknown")) {
    const cryptoConsent = QUESTION_BY_ID.get("q15");
    if (!cryptoConsent) {
      console.error("La question de consentement crypto est introuvable.");
      return NextResponse.json({ error: "Impossible de calculer votre estimation." }, { status: 500 });
    }
    const validationError = validateAnswer(cryptoConsent, answers.q15);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  }
  if (typeof answers.q1 === "string" && calculateAge(answers.q1) < 18) {
    return NextResponse.json({ error: "Les offres Primz sont réservées aux personnes majeures." }, { status: 403 });
  }
  const visibleQuestions = [
    ...getVisibleQuestions("discover", answers),
    ...getVisibleQuestions("details", answers),
  ];
  const visibleIds = new Set(visibleQuestions.map((question) => question.id));
  for (const [questionId, answer] of Object.entries(answers)) {
    const question = QUESTION_BY_ID.get(questionId);
    if (!question || !visibleIds.has(questionId)) {
      return NextResponse.json({ error: "Une question envoyée n'est pas disponible." }, { status: 400 });
    }
    const validationError = validateAnswer(question, answer);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const supabase = getSupabaseServer();
  const { data: rows, error } = await supabase
    .from("campaigns")
    .select("id, slug, logo_url, nom, entreprise, categorie, statut_publication, lien_affiliation, code_parrainage, date_debut, date_fin, quota_parrain_max, quota_utilise, pays_eligibles, age_min, mise_de_depart_eur, duree_active_minutes, depenses_requises_eur, foyer_exclu, appareils, gain_brut_eur, gain_net_eur, mise_recuperable, montant_recuperable_eur, frais_eventuels_eur, delai_estime_jours_min, delai_estime_jours_max")
    .eq("statut_publication", "publiee");
  if (error) {
    console.error("Chargement des campagnes publiées impossible:", error.message);
    return NextResponse.json({ error: "Impossible de calculer votre estimation." }, { status: 500 });
  }

  const parsedCampaigns = campaignRowsSchema.safeParse(rows ?? []);
  if (!parsedCampaigns.success) {
    console.error("Format de campagne invalide pour le questionnaire:", parsedCampaigns.error.message);
    return NextResponse.json({ error: "Impossible de calculer votre estimation." }, { status: 500 });
  }
  const campaigns: EligibilityCampaign[] = parsedCampaigns.data.map((campaign) => {
    const payout = getPayoutDetails(
      campaign.slug,
      campaign.delai_estime_jours_min,
      campaign.delai_estime_jours_max,
    );
    return {
      ...campaign,
      delai_estime_jours_min: payout.minimumDays,
      delai_estime_jours_max: payout.maximumDays,
      lien_affiliation: campaign.lien_affiliation ?? "",
      code_parrainage: campaign.code_parrainage ?? "",
      quota_utilise: campaign.quota_utilise ?? 0,
      pays_eligibles: campaign.pays_eligibles ?? [],
      age_min: campaign.age_min ?? 18,
      depenses_requises_eur: campaign.depenses_requises_eur ?? 0,
      mise_recuperable: campaign.mise_recuperable ?? "non",
      frais_eventuels_eur: campaign.frais_eventuels_eur ?? 0,
      foyer_exclu: campaign.foyer_exclu ?? false,
      appareils: campaign.appareils ?? [],
      eligibilite: { inclusion: [], exclusion: [], autres_conditions: [] },
    };
  });
  const campaignIds = campaigns.map((campaign) => campaign.id);
  let rulesByCampaign = new Map<string, Array<{ option_id: string; type: string }>>();
  if (campaignIds.length) {
    const { data: rules, error: rulesError } = await supabase
      .from("eligibility_rules")
      .select("campaign_id, option_id, type")
      .in("campaign_id", campaignIds)
      .eq("type", "exclude")
      .not("option_id", "is", null);
    if (rulesError) {
      console.error("Chargement des règles d'éligibilité impossible:", rulesError.message);
      return NextResponse.json({ error: "Impossible de calculer votre estimation." }, { status: 500 });
    }

    const parsedRules = z.array(z.object({
      campaign_id: z.string(),
      option_id: z.string().nullable(),
      type: z.string(),
    })).safeParse(rules ?? []);
    if (!parsedRules.success) {
      console.error("Format de règle d'éligibilité invalide:", parsedRules.error.message);
      return NextResponse.json({ error: "Impossible de calculer votre estimation." }, { status: 500 });
    }
    const ruleRows = parsedRules.data.filter(
      (rule): rule is typeof rule & { option_id: string } => rule.option_id !== null,
    );
    const optionIds = [...new Set(ruleRows.map((rule) => rule.option_id))];
    const { data: options, error: optionsError } = optionIds.length
      ? await supabase.from("question_options").select("id, value").in("id", optionIds)
      : { data: [], error: null };
    if (optionsError) {
      console.error("Chargement des options d'éligibilité impossible:", optionsError.message);
      return NextResponse.json({ error: "Impossible de calculer votre estimation." }, { status: 500 });
    }
    const parsedOptions = z.array(z.object({ id: z.string(), value: z.string() })).safeParse(options ?? []);
    if (!parsedOptions.success) {
      console.error("Format d'option d'éligibilité invalide:", parsedOptions.error.message);
      return NextResponse.json({ error: "Impossible de calculer votre estimation." }, { status: 500 });
    }
    const optionValues = new Map(parsedOptions.data.map((option) => [option.id, option.value]));
    rulesByCampaign = new Map();
    for (const rule of ruleRows) {
      const option = optionValues.get(rule.option_id);
      if (!option) continue;
      const current = rulesByCampaign.get(rule.campaign_id) ?? [];
      current.push({ option_id: option, type: rule.type });
      rulesByCampaign.set(rule.campaign_id, current);
    }
  }

  const eligibleCampaigns: EligibilityCampaign[] = campaigns.map((campaign) => ({
    ...campaign,
    eligibilite: {
      inclusion: [],
      exclusion: (rulesByCampaign.get(campaign.id) ?? []).map((rule) => ({
        question: "",
        option: rule.option_id,
      })),
      autres_conditions: [],
    },
  }));
  const estimate = calculateQuestionnaireEstimate(answers, eligibleCampaigns);
  const eligibleIds = new Set(estimate.eligibleCampaignIds);
  const matchedCampaigns = parsedCampaigns.data
    .filter((campaign) => eligibleIds.has(campaign.id))
    .map((campaign) => {
      const catalogueCampaign = publishedCampaignBySlug.get(campaign.slug);
      const payout = getPayoutDetails(
        campaign.slug,
        campaign.delai_estime_jours_min,
        campaign.delai_estime_jours_max,
      );
      return {
        id: campaign.id,
        slug: campaign.slug,
        logoUrl: campaign.logo_url?.startsWith("/logos/")
          ? campaign.logo_url
          : catalogueCampaign?.logo_url ?? null,
        name: campaign.nom,
        company: campaign.entreprise,
        category: campaign.categorie,
        netGain: campaign.gain_net_eur,
        upfrontBudget: (campaign.mise_de_depart_eur ?? 0) + (campaign.depenses_requises_eur ?? 0),
        activeMinutes: campaign.duree_active_minutes,
        payoutBadge: payout.badge,
        payoutMinDays: payout.minimumDays,
        payoutMaxDays: payout.maximumDays,
        withdrawalThreshold: catalogueCampaign?.seuil_retrait_eur ?? null,
      };
    })
    .sort((left, right) =>
      estimate.eligibleCampaignIds.indexOf(left.id) - estimate.eligibleCampaignIds.indexOf(right.id),
    );

  return NextResponse.json(
    { estimate, campaigns: matchedCampaigns },
    { headers: { "Cache-Control": "no-store" } },
  );
}
