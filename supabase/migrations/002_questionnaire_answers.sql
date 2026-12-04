create or replace function save_user_questionnaire_answers(
  p_user_id uuid,
  p_answers jsonb,
  p_completed boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_answers is null or jsonb_typeof(p_answers) is distinct from 'object' then
    raise exception 'Questionnaire answers must be a JSON object';
  end if;

  if exists (
    select 1
    from jsonb_each(p_answers) answer
    left join questions question on question.id = answer.key and question.is_active
    where question.id is null
  ) then
    raise exception 'Unknown or inactive questionnaire question';
  end if;

  if exists (
    select 1
    from jsonb_each(p_answers) answer
    join questions question on question.id = answer.key
    cross join lateral (
      select jsonb_array_elements(answer.value) as value
      where jsonb_typeof(answer.value) = 'array'
      union all
      select answer.value
      where jsonb_typeof(answer.value) <> 'array'
    ) selected
    left join question_options qo
      on qo.question_id = question.id
      and qo.value = selected.value #>> '{}'
    where question.type in ('choice', 'multiple')
      and qo.id is null
  ) then
    raise exception 'Invalid questionnaire option';
  end if;

  delete from user_answers where user_id = p_user_id;

  insert into user_answers (user_id, question_id, option_id, value_json)
  select
    p_user_id,
    answer.key,
    qo.id,
    selected.value
  from jsonb_each(p_answers) answer
  join questions question on question.id = answer.key
  cross join lateral (
    select jsonb_array_elements(answer.value) as value
    where jsonb_typeof(answer.value) = 'array'
    union all
    select answer.value
    where jsonb_typeof(answer.value) <> 'array'
  ) selected
  left join question_options qo
    on qo.question_id = question.id
    and qo.value = selected.value #>> '{}';

  update profiles
  set
    birth_date = nullif(p_answers ->> 'q1', '')::date,
    country = nullif(p_answers ->> 'q2', ''),
    onboarding_status = case when p_completed then 'complete' else 'incomplete' end,
    zero_euro_mode = coalesce(p_answers ->> 'q3' = '0', false),
    consent_rgpd_at = case
      when p_answers ->> 'q17' = 'true' then now()
      else null
    end
  where id = p_user_id;

  insert into user_goals (user_id, target_amount)
  values (p_user_id, nullif(p_answers ->> 'q6', '')::numeric)
  on conflict (user_id) do update
  set target_amount = excluded.target_amount;
end;
$$;

revoke all on function save_user_questionnaire_answers(uuid, jsonb, boolean) from public;
revoke all on function save_user_questionnaire_answers(uuid, jsonb, boolean) from anon, authenticated;
grant execute on function save_user_questionnaire_answers(uuid, jsonb, boolean) to service_role;
