-- FlashDevis : échéance des factures et relances automatiques par e-mail.
-- À coller dans le SQL Editor de Supabase après 0008. On peut le relancer sans risque.

alter table public.entreprises
  add column if not exists delai_paiement_jours int not null default 30,   -- échéance des factures, en jours après émission (0 : à réception)
  add column if not exists relances_auto boolean not null default false;   -- rappels envoyés au client par e-mail (option, désactivée par défaut)
grant update (delai_paiement_jours, relances_auto) on public.entreprises to authenticated;

alter table public.devis
  add column if not exists relance_auto_etape int not null default 0,      -- dernière relance automatique envoyée (1 à 4)
  add column if not exists relance_auto_le timestamptz,
  add column if not exists relances_stop boolean not null default false;   -- le client ne veut plus de rappel pour cette facture

-- Émet la facture d'un devis signé, avec son numéro définitif et son échéance (délai de paiement du profil)
create or replace function public.facturer_devis(p_devis uuid)
returns public.devis language plpgsql security definer set search_path = public as $$
declare d devis; v_delai int;
begin
  select * into d from devis where id = p_devis and user_id = auth.uid() for update;
  if not found then raise exception 'Devis introuvable'; end if;
  if d.facture is not null then return d; end if;
  if d.statut <> 'signe' then raise exception 'Le devis doit être signé avant d’être facturé.'; end if;
  select least(greatest(coalesce(delai_paiement_jours, 30), 0), 60) into v_delai from entreprises where user_id = d.user_id;
  perform set_config('flashdevis.facturation', 'oui', true);
  update devis set facture = jsonb_build_object('numero', prochain_numero(d.user_id, 'F'), 'date', now(), 'payee', false, 'echeance', now() + make_interval(days => coalesce(v_delai, 30))),
    statut = 'facture', maj_le = now()
  where id = d.id returning * into d;
  return d;
end $$;
grant execute on function public.facturer_devis(uuid) to authenticated;
