-- FlashDevis : notification push à l'artisan quand son client ouvre le devis pour la première fois.
-- À coller dans le SQL Editor de Supabase après 0006_push.sql. On peut le relancer sans risque.
alter table public.devis add column if not exists ouverture_notifiee_le timestamptz;

-- Réserve la notification « devis ouvert » : une seule fois par devis, seulement s'il a été ouvert par le client et n'est pas encore signé
create or replace function public.reserver_notification_ouverture(p_jeton uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  update devis d set ouverture_notifiee_le = now()
  where d.jeton_signature = p_jeton and d.ouvertures > 0 and d.signature is null and d.ouverture_notifiee_le is null
  returning jsonb_build_object('id', d.id, 'user_id', d.user_id, 'numero', d.numero, 'titre', d.titre, 'client', d.client->>'nom') into r;
  return r;
end $$;
revoke all on function public.reserver_notification_ouverture(uuid) from public, anon, authenticated;
