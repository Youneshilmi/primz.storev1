import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { getSupabaseServer } from "../lib/supabase-service";
import { getQuestionnaireSeedData } from "../lib/questionnaire-seed";

loadEnvConfig(process.cwd());

async function checkDb(
  operation: string,
  request: PromiseLike<{ error: { message: string } | null }>,
) {
  const { error } = await request;
  if (error) throw new Error(`${operation}: ${error.message}`);
}

async function seed() {
  const supabase = getSupabaseServer();
  const source = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data/catalogue_campagnes_belgique.json"), "utf8"),
  );

  const { questions, options } = getQuestionnaireSeedData();

  await checkDb("Import des questions", supabase.from("questions").upsert(questions));
  await checkDb("Import des options", supabase.from("question_options").upsert(options));

  for (const campaign of source.campagnes) {
    await checkDb(`Import de l'entreprise ${campaign.entreprise}`, supabase.from("companies").upsert({
      id: campaign.entreprise.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: campaign.entreprise,
      slug: campaign.entreprise.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    }));

    await checkDb(`Import de la campagne ${campaign.id}`, supabase.from("campaigns").upsert({
      id: campaign.id,
      slug: campaign.slug,
      nom: campaign.nom,
      entreprise: campaign.entreprise,
      categorie: campaign.categorie,
      accroche: campaign.accroche,
      description: campaign.description,
      gain_brut_eur: campaign.gain_brut_eur,
      gain_net_eur: campaign.gain_net_eur,
      gain_parrain_eur: campaign.gain_parrain_eur,
      mise_de_depart_eur: campaign.mise_de_depart_eur,
      mise_recuperable: campaign.mise_recuperable,
      montant_recuperable_eur: campaign.montant_recuperable_eur,
      frais_eventuels_eur: campaign.frais_eventuels_eur,
      depenses_requises_eur: campaign.depenses_requises_eur,
      delai_de_blocage_jours: campaign.delai_de_blocage_jours,
      delai_estime_jours_min: campaign.delai_estime_jours_min,
      delai_estime_jours_max: campaign.delai_estime_jours_max,
      delai_versement_jours_min: campaign.delai_versement_jours_min,
      delai_versement_jours_max: campaign.delai_versement_jours_max,
      duree_active_minutes: campaign.duree_active_minutes,
      seuil_retrait_eur: campaign.seuil_retrait_eur ?? null,
      difficulte: campaign.difficulte,
      score_facilite: campaign.score_facilite,
      appareils: campaign.appareils,
      pays_eligibles: campaign.pays_eligibles,
      age_min: campaign.age_min,
      foyer_exclu: campaign.foyer_exclu,
      lien_affiliation: campaign.lien_affiliation || null,
      code_parrainage: campaign.code_parrainage || null,
      logo_url: campaign.logo_url || null,
      statut_publication: "brouillon",
      date_debut: campaign.date_debut,
      date_fin: campaign.date_fin,
      quota_parrain_max: campaign.quota_parrain_max,
      fenetre_parrain: campaign.fenetre_parrain,
      fiabilite_donnees: campaign.fiabilite_donnees,
      points_a_confirmer: campaign.points_a_confirmer,
      sources: campaign.sources,
      regles_programme_verifiees: false,
    }));

    await checkDb(`Suppression des étapes existantes pour ${campaign.id}`,
      supabase.from("campaign_steps").delete().eq("campaign_id", campaign.id));
    await checkDb(`Import des étapes pour ${campaign.id}`, supabase.from("campaign_steps").insert(
      campaign.etapes.map((step: Record<string, string | null>, index: number) => ({
        campaign_id: campaign.id,
        sort_order: index + 1,
        titre: step.titre,
        description: step.description,
        astuce: step.astuce,
        avertissement: step.avertissement,
      })),
    ));

    await checkDb(`Suppression des règles existantes pour ${campaign.id}`,
      supabase.from("eligibility_rules").delete().eq("campaign_id", campaign.id));
    for (const exclusion of campaign.eligibilite.exclusion ?? []) {
      const option = options.find((item) => item.label === exclusion.option);
      if (!option) continue;
      await checkDb(`Import d'une règle pour ${campaign.id}`, supabase.from("eligibility_rules").insert({
        campaign_id: campaign.id,
        question_id: option.question_id,
        option_id: option.id,
        type: "exclude",
        operator: "contains",
        value: exclusion.option,
      }));
    }

    if (campaign.fiabilite_enquete) {
      await checkDb(`Import de la fiche fiabilité pour ${campaign.id}`, supabase.from("campaign_reliability").upsert({
        campaign_id: campaign.id,
        withdrawal_tested: Boolean(campaign.fiabilite_enquete.retrait_teste),
        verification_status: campaign.fiabilite_enquete.statut ?? "Non vérifié",
        payment_methods: ["PayPal", "Skrill", "Cartes cadeaux"],
      }));
    }
  }

  await checkDb("Import des paramètres", supabase.from("app_settings").upsert([
    { key: "plan_weights", value_json: { facilite:25, zeroEuro:25, rapidite:15, gain:20, urgence:10, temps:5 } },
    { key: "expire_bientot_jours", value_json: { value: 7 } },
    { key: "delai_global", value_json: { value: "max" } },
    { key: "category_active", value_json: { jeux_argent:false } },
  ]));

  const campaignIds = source.campagnes.map((campaign: { id: string }) => campaign.id);
  const { data: seededCampaigns, error: campaignError } = await supabase
    .from("campaigns")
    .select("id, statut_publication, lien_affiliation")
    .in("id", campaignIds);
  if (campaignError) throw campaignError;
  const { data: seededQuestions, error: questionError } = await supabase
    .from("questions")
    .select("id")
    .in("id", questions.map((question) => question.id));
  if (questionError) throw questionError;
  const { data: seededSteps, error: stepError } = await supabase
    .from("campaign_steps")
    .select("id")
    .in("campaign_id", campaignIds);
  if (stepError) throw stepError;

  const expectedSteps = source.campagnes.reduce(
    (total: number, campaign: { etapes: unknown[] }) => total + campaign.etapes.length,
    0,
  );
  if (
    seededCampaigns.length !== campaignIds.length ||
    seededQuestions.length !== questions.length ||
    seededSteps.length !== expectedSteps ||
    seededCampaigns.some(
      (campaign) => campaign.statut_publication !== "brouillon" || campaign.lien_affiliation,
    )
  ) {
    throw new Error("Vérification du seed échouée: données absentes ou statut campagne inattendu.");
  }

  console.log(
    `Seed vérifié : ${seededCampaigns.length} campagnes brouillon, ${seededQuestions.length} questions, ${seededSteps.length} étapes.`,
  );
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
