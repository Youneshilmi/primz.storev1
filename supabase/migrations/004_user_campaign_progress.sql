alter table user_campaign_status
  add column if not exists amount_claimed_eur numeric,
  add column if not exists completed_at timestamptz;

create index if not exists user_campaign_status_user_status_idx
  on user_campaign_status (user_id, status)
  where hidden = false;
