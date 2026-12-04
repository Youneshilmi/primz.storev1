alter table campaigns
  add column if not exists seuil_retrait_eur numeric;

update campaigns as campaign
set
  duree_active_minutes = metrics.duree_active_minutes,
  delai_estime_jours_min = metrics.delai_min,
  delai_estime_jours_max = metrics.delai_max,
  delai_versement_jours_min = metrics.delai_min,
  delai_versement_jours_max = metrics.delai_max,
  seuil_retrait_eur = metrics.seuil_retrait_eur
from (values
  ('coinbase', 20, 0, 2, null::numeric),
  ('superpay-me', 180, 0, 0, 10::numeric),
  ('gemsloot', 180, 0, 0, 25::numeric),
  ('widilo', 5, 0, 0, 20::numeric),
  ('ing-belgique', 20, 0, 0, null::numeric),
  ('freecash', 5, 0, 0, 20::numeric),
  ('uber-eats', 5, 0, 0, null::numeric),
  ('blox-crypto', 5, 0, 0, null::numeric),
  ('igraal', 5, 0, 0, 18::numeric)
) as metrics(slug, duree_active_minutes, delai_min, delai_max, seuil_retrait_eur)
where campaign.slug = metrics.slug;
