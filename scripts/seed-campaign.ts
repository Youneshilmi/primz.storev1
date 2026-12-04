import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { getSupabaseServer } from "../lib/supabase-service";
import type { Campaign } from "../lib/types";

loadEnvConfig(process.cwd());

async function seedCampaign() {
  const slug = process.argv[2];
  if (!slug) throw new Error("Usage : npm run seed:campaign -- <slug>");

  const source = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data", "catalogue_campagnes_belgique.json"), "utf8"),
  ) as { campagnes: Campaign[] };
  const campaign = source.campagnes.find((item) => item.slug === slug);
  if (!campaign) throw new Error(`Campagne absente du catalogue : ${slug}`);
  if (campaign.statut_publication !== "publiee") {
    throw new Error(`La campagne ${slug} n'est pas marquée comme publiée dans le catalogue.`);
  }

  const supabase = getSupabaseServer();
  const companyId = campaign.entreprise.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const { error: companyError } = await supabase.from("companies").upsert({
    id: companyId,
    name: campaign.entreprise,
    slug: companyId,
  });
  if (companyError) throw new Error(`Import de l'entreprise ${campaign.entreprise} : ${companyError.message}`);

  const { data, error } = await supabase.from("campaigns").upsert({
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
    delai_de_blocage_jours: campaign.delai_de_blocage_jours ?? null,
    delai_estime_jours_min: campaign.delai_estime_jours_min,
    delai_estime_jours_max: campaign.delai_estime_jours_max,
    delai_versement_jours_min: campaign.delai_versement_jours_min ?? null,
    delai_versement_jours_max: campaign.delai_versement_jours_max ?? null,
    duree_active_minutes: campaign.duree_active_minutes,
    difficulte: campaign.difficulte,
    score_facilite: campaign.score_facilite,
    appareils: campaign.appareils,
    pays_eligibles: campaign.pays_eligibles,
    age_min: campaign.age_min,
    foyer_exclu: campaign.foyer_exclu,
    lien_affiliation: campaign.lien_affiliation || null,
    code_parrainage: campaign.code_parrainage || null,
    logo_url: campaign.logo_url || null,
    statut_publication: campaign.statut_publication,
    date_debut: campaign.date_debut,
    date_fin: campaign.date_fin,
    derniere_verification_offre: campaign.derniere_verification_offre,
    quota_parrain_max: campaign.quota_parrain_max,
    fenetre_parrain: campaign.fenetre_parrain ?? null,
    fiabilite_donnees: campaign.fiabilite_donnees,
    points_a_confirmer: campaign.points_a_confirmer,
    sources: campaign.sources,
    regles_programme_verifiees: campaign.regles_programme_verifiees,
  }).select("id, slug, statut_publication, gain_net_eur, lien_affiliation, delai_estime_jours_min, delai_estime_jours_max").single();
  if (error) throw new Error(`Import de la campagne ${slug} : ${error.message}`);
  if (
    data.id !== campaign.id ||
    data.slug !== campaign.slug ||
    data.statut_publication !== campaign.statut_publication ||
    Number(data.gain_net_eur) !== campaign.gain_net_eur ||
    data.lien_affiliation !== campaign.lien_affiliation ||
    data.delai_estime_jours_min !== campaign.delai_estime_jours_min ||
    data.delai_estime_jours_max !== campaign.delai_estime_jours_max
  ) {
    throw new Error(`Vérification après import échouée pour la campagne ${slug}.`);
  }

  console.log(`Campagne synchronisée et vérifiée : ${slug} (${campaign.gain_net_eur} €).`);
}

seedCampaign().catch((error) => {
  console.error(error);
  process.exit(1);
});
