update campaigns
set mise_recuperable = 'totalement',
    montant_recuperable_eur = 30
where slug = 'coinbase';

update campaigns
set gain_net_eur = 10
where slug = 'blox-crypto';

update user_campaign_status
set amount_claimed_eur = 10,
    updated_at = now()
where campaign_id = (select id from campaigns where slug = 'blox-crypto')
  and status = 'terminee'
  and amount_claimed_eur is distinct from 10;
