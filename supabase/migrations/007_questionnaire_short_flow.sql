update questions
set label = 'Combien pouvez-vous avancer ?'
where id = 'q3';

update question_options
set label = 'Plus de 50 €'
where id = 'q3-99999';

update question_options
set label = 'Surprenez-moi'
where id = 'q14-unknown';

insert into questions (id, section, label, type, sort_order, is_active, show_if)
values (
  'q21',
  'Votre éligibilité',
  'J''ai 18 ans ou plus et je réside en Belgique',
  'choice',
  20,
  true,
  '{}'::jsonb
)
on conflict (id) do update
set section = excluded.section,
    label = excluded.label,
    type = excluded.type,
    sort_order = excluded.sort_order,
    is_active = excluded.is_active,
    show_if = excluded.show_if;

insert into question_options (id, question_id, label, value, sort_order)
values ('q21-true', 'q21', 'Oui, je confirme', 'true', 1)
on conflict (id) do update
set question_id = excluded.question_id,
    label = excluded.label,
    value = excluded.value,
    sort_order = excluded.sort_order;
