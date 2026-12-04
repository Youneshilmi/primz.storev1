update campaigns
set
  statut_publication = 'archivee',
  updated_at = now()
where id in ('yoin', 'bunq', 'bitvavo', 'totalenergies-be')
  and statut_publication <> 'archivee';
