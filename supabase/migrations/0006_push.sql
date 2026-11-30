-- Notifications push : un abonnement par téléphone ou navigateur où l'artisan les a activées.
create table if not exists public.push_abonnements (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  cree_le timestamptz not null default now()
);
alter table public.push_abonnements enable row level security;
drop policy if exists "artisan gère ses abonnements push" on public.push_abonnements;
create policy "artisan gère ses abonnements push" on public.push_abonnements for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- La réservation de la notification de signature renvoie aussi l'artisan, pour lui envoyer la notification push
create or replace function public.reserver_notification_signature(p_jeton uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform set_config('flashdevis.notification', 'oui', true);
  update devis d set signature_notifiee_le = now()
  where d.jeton_signature = p_jeton and d.signature is not null and d.signature_notifiee_le is null
  returning jsonb_build_object('id', d.id, 'user_id', d.user_id, 'numero', d.numero, 'titre', d.titre, 'lignes', d.lignes, 'client', d.client->>'nom', 'signataire', d.signature->>'nom',
    'email', (select coalesce(nullif(e.email, ''), u.email) from entreprises e join auth.users u on u.id = e.user_id where e.user_id = d.user_id),
    'regime', (select regime_tva from entreprises e where e.user_id = d.user_id)) into r;
  return r;
end $$;
revoke all on function public.reserver_notification_signature(uuid) from public, anon, authenticated;
