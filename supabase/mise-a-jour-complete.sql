-- FlashDevis : met la base à jour d'un coup (scripts 0002 à 0009, dans l'ordre). À coller en entier dans le SQL Editor de Supabase, puis Run.
-- Chaque partie peut être relancée sans risque : lancer ce fichier sur une base déjà à jour ne change rien. (0001, la création de la base, n'y est pas.)

-- ============ 0002_suivi.sql ============
-- FlashDevis : suivi des devis (refonte de l'interface).
-- Date d'envoi, date de paiement et ouvertures du lien de signature, tenues par la base : l'appli ne peut pas les falsifier.
-- À coller dans le SQL Editor de Supabase après 0001_schema.sql. Sans ce script, l'appli fonctionne (elle se base sur la date de création).

alter table public.devis
  add column if not exists envoye_le timestamptz,
  add column if not exists payee_le timestamptz,
  add column if not exists ouvertures int not null default 0,
  add column if not exists ouvert_le timestamptz;

-- Mêmes règles qu'en 0001, plus le remplissage automatique des dates de suivi
create or replace function public.avant_devis()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_plan text; v_nb int;
begin
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();                      -- impossible de créer un devis pour quelqu'un d'autre
    select plan into v_plan from entreprises where user_id = new.user_id;
    if coalesce(v_plan, 'gratuit') = 'gratuit' then  -- offre gratuite : 3 devis par mois
      select count(*) into v_nb from devis where user_id = new.user_id and cree_le >= date_trunc('month', now() at time zone 'Europe/Paris');
      if v_nb >= 3 then raise exception 'QUOTA_GRATUIT' using hint = 'Passez à l’offre Pro pour des devis illimités.'; end if;
    end if;
    new.numero := prochain_numero(new.user_id, 'D');
    new.jeton_signature := gen_random_uuid();
    new.signature := null; new.facture := null;
    if new.statut not in ('brouillon', 'envoye') then new.statut := 'brouillon'; end if;
    new.envoye_le := case when new.statut = 'envoye' then now() end;
    new.payee_le := null; new.ouvertures := 0; new.ouvert_le := null;
  else
    new.user_id := old.user_id; new.numero := old.numero; new.jeton_signature := old.jeton_signature; new.cree_le := old.cree_le;
    if coalesce(current_setting('flashdevis.signature_client', true), '') <> 'oui' then
      new.signature := old.signature;               -- seule la fonction signer_devis (lien du client) peut la remplir
    end if;
    if old.facture is not null then                 -- une facture émise ne se modifie plus, sauf son statut de paiement
      new.lignes := old.lignes; new.client := old.client; new.titre := old.titre;
      new.facture := jsonb_set(old.facture, '{payee}', coalesce(new.facture->'payee', old.facture->'payee'));
      new.statut := 'facture';
    elsif new.facture is not null or new.statut = 'facture' then
      if coalesce(current_setting('flashdevis.facturation', true), '') <> 'oui' then
        raise exception 'Utilisez la fonction facturer_devis pour émettre une facture.';
      end if;
    end if;
    -- suivi : première date d'envoi conservée, date de paiement posée quand la facture passe à payée
    new.envoye_le := coalesce(old.envoye_le, case when new.statut = 'envoye' then now() end);
    new.payee_le := case when coalesce((new.facture->>'payee')::boolean, false) then coalesce(old.payee_le, now()) end;
    if coalesce(current_setting('flashdevis.ouverture', true), '') <> 'oui' then
      new.ouvertures := old.ouvertures; new.ouvert_le := old.ouvert_le;   -- seule noter_ouverture les change
    end if;
    new.maj_le := now();
  end if;
  return new;
end $$;

-- Le client ouvre son lien : on le compte (sauf si c'est l'artisan lui-même qui regarde)
create or replace function public.noter_ouverture(p_jeton uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('flashdevis.ouverture', 'oui', true);
  update devis set ouvertures = ouvertures + 1, ouvert_le = now()
  where jeton_signature = p_jeton and statut in ('envoye', 'signe') and user_id is distinct from auth.uid();
end $$;
grant execute on function public.noter_ouverture(uuid) to anon, authenticated;

-- Devis existants : date d'envoi approximée par la date de création, paiement par la date de facture (déclencheur suspendu le temps de la reprise)
alter table public.devis disable trigger avant_devis;
update public.devis set envoye_le = cree_le where envoye_le is null and statut in ('envoye', 'signe', 'refuse', 'facture');
update public.devis set payee_le = (facture->>'date')::timestamptz where payee_le is null and coalesce((facture->>'payee')::boolean, false);
alter table public.devis enable trigger avant_devis;

-- ============ 0003_lancement.sql ============
-- FlashDevis : préparation du lancement.
-- Logo de l'artisan sur ses documents, et limite de rédactions par l'assistant tenue par la base (protège le crédit de l'API).
-- À coller dans le SQL Editor de Supabase après 0002_suivi.sql. On peut le relancer sans risque.

-- Logo : image réduite par l'appli (300 px au plus), stockée avec la fiche entreprise
alter table public.entreprises add column if not exists logo text;
alter table public.entreprises drop constraint if exists logo_valide;
alter table public.entreprises add constraint logo_valide check (logo is null or (logo ~ '^data:image/(png|jpeg);base64,' and length(logo) <= 200000));
grant update (logo) on public.entreprises to authenticated;

-- Rédactions par l'assistant : 20 par heure et 60 par jour et par compte
create table if not exists public.generations (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now()
);
create index if not exists generations_par_compte on public.generations (user_id, cree_le desc);
alter table public.generations enable row level security;   -- aucune politique : accessible seulement via consommer_generation

create or replace function public.consommer_generation()
returns boolean language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); h int; j int;
begin
  if u is null then return false; end if;
  perform pg_advisory_xact_lock(hashtext(u::text));      -- deux rédactions simultanées ne passent pas toutes les deux sous la limite
  select count(*) filter (where cree_le > now() - interval '1 hour'), count(*) into h, j
  from generations where user_id = u and cree_le > now() - interval '1 day';
  if h >= 20 or j >= 60 then return false; end if;
  insert into generations (user_id) values (u);
  delete from generations where user_id = u and cree_le < now() - interval '2 days';
  return true;
end $$;
revoke all on function public.consommer_generation() from public, anon;
grant execute on function public.consommer_generation() to authenticated;

-- ============ 0004_acompte_notification.sql ============
-- FlashDevis : facture d'acompte et e-mail à l'artisan quand son client signe.
-- À coller dans le SQL Editor de Supabase après 0003_lancement.sql. On peut le relancer sans risque.

alter table public.devis
  add column if not exists acompte jsonb,                -- { numero, date, pct, payee, payee_le } : facture d'acompte, émise par facturer_acompte
  add column if not exists signature_notifiee_le timestamptz;   -- e-mail « votre client a signé » envoyé

-- Mêmes règles qu'en 0002, plus : acompte émis seulement par facturer_acompte, devis figé dès qu'un acompte est facturé
create or replace function public.avant_devis()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_plan text; v_nb int;
begin
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    select plan into v_plan from entreprises where user_id = new.user_id;
    if coalesce(v_plan, 'gratuit') = 'gratuit' then
      select count(*) into v_nb from devis where user_id = new.user_id and cree_le >= date_trunc('month', now() at time zone 'Europe/Paris');
      if v_nb >= 3 then raise exception 'QUOTA_GRATUIT' using hint = 'Passez à l’offre Pro pour des devis illimités.'; end if;
    end if;
    new.numero := prochain_numero(new.user_id, 'D');
    new.jeton_signature := gen_random_uuid();
    new.signature := null; new.facture := null; new.acompte := null; new.signature_notifiee_le := null;
    if new.statut not in ('brouillon', 'envoye') then new.statut := 'brouillon'; end if;
    new.envoye_le := case when new.statut = 'envoye' then now() end;
    new.payee_le := null; new.ouvertures := 0; new.ouvert_le := null;
  else
    new.user_id := old.user_id; new.numero := old.numero; new.jeton_signature := old.jeton_signature; new.cree_le := old.cree_le;
    if coalesce(current_setting('flashdevis.signature_client', true), '') <> 'oui' then
      new.signature := old.signature;
    end if;
    -- acompte : seule facturer_acompte le crée ; ensuite, seul son statut payé change (avec sa date)
    if coalesce(current_setting('flashdevis.acompte', true), '') <> 'oui' then
      new.acompte := case when old.acompte is null then null else
        jsonb_set(jsonb_set(old.acompte, '{payee}', coalesce(new.acompte->'payee', old.acompte->'payee')), '{payee_le}',
          case when coalesce((new.acompte->>'payee')::boolean, (old.acompte->>'payee')::boolean, false) then coalesce(nullif(old.acompte->'payee_le', 'null'::jsonb), to_jsonb(now())) else 'null'::jsonb end) end;
    end if;
    if old.facture is not null or old.acompte is not null then   -- facture ou acompte émis : le contenu du devis ne bouge plus
      new.lignes := old.lignes; new.client := old.client; new.titre := old.titre;
    end if;
    if old.facture is not null then
      new.facture := jsonb_set(old.facture, '{payee}', coalesce(new.facture->'payee', old.facture->'payee'));
      new.statut := 'facture';
    elsif new.facture is not null or new.statut = 'facture' then
      if coalesce(current_setting('flashdevis.facturation', true), '') <> 'oui' then
        raise exception 'Utilisez la fonction facturer_devis pour émettre une facture.';
      end if;
    end if;
    new.envoye_le := coalesce(old.envoye_le, case when new.statut = 'envoye' then now() end);
    new.payee_le := case when coalesce((new.facture->>'payee')::boolean, false) then coalesce(old.payee_le, now()) end;
    if coalesce(current_setting('flashdevis.ouverture', true), '') <> 'oui' then
      new.ouvertures := old.ouvertures; new.ouvert_le := old.ouvert_le;
    end if;
    if coalesce(current_setting('flashdevis.notification', true), '') <> 'oui' then
      new.signature_notifiee_le := old.signature_notifiee_le;
    end if;
    new.maj_le := now();
  end if;
  return new;
end $$;

-- Émet la facture d'acompte d'un devis signé (numéro dans la même suite que les factures)
create or replace function public.facturer_acompte(p_devis uuid, p_pct numeric)
returns public.devis language plpgsql security definer set search_path = public as $$
declare d devis;
begin
  if p_pct is null or p_pct <= 0 or p_pct >= 100 then raise exception 'Pourcentage d’acompte invalide.'; end if;
  select * into d from devis where id = p_devis and user_id = auth.uid() for update;
  if not found then raise exception 'Devis introuvable'; end if;
  if d.acompte is not null then return d; end if;
  if d.statut <> 'signe' or d.facture is not null then raise exception 'L’acompte se facture sur un devis signé, avant la facture finale.'; end if;
  perform set_config('flashdevis.acompte', 'oui', true);
  update devis set acompte = jsonb_build_object('numero', prochain_numero(d.user_id, 'F'), 'date', now(), 'pct', p_pct, 'payee', false, 'payee_le', null), maj_le = now()
  where id = d.id returning * into d;
  return d;
end $$;
grant execute on function public.facturer_acompte(uuid, numeric) to authenticated;

-- E-mail « votre client a signé » : réserve l'envoi une seule fois par devis signé (appelée par le serveur uniquement)
create or replace function public.reserver_notification_signature(p_jeton uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform set_config('flashdevis.notification', 'oui', true);
  update devis d set signature_notifiee_le = now()
  where d.jeton_signature = p_jeton and d.signature is not null and d.signature_notifiee_le is null
  returning jsonb_build_object('id', d.id, 'numero', d.numero, 'titre', d.titre, 'lignes', d.lignes, 'client', d.client->>'nom', 'signataire', d.signature->>'nom',
    'email', (select coalesce(nullif(e.email, ''), u.email) from entreprises e join auth.users u on u.id = e.user_id where e.user_id = d.user_id),
    'regime', (select regime_tva from entreprises e where e.user_id = d.user_id)) into r;
  return r;
end $$;
create or replace function public.liberer_notification_signature(p_jeton uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('flashdevis.notification', 'oui', true);
  update devis set signature_notifiee_le = null where jeton_signature = p_jeton;
end $$;
revoke all on function public.reserver_notification_signature(uuid) from public, anon, authenticated;
revoke all on function public.liberer_notification_signature(uuid) from public, anon, authenticated;

-- Une facture d'acompte émise doit être conservée, comme une facture : le devis ne se supprime plus
drop policy if exists "artisan supprime ses devis non facturés" on public.devis;
create policy "artisan supprime ses devis non facturés" on public.devis for delete using (user_id = auth.uid() and facture is null and acompte is null);

-- ============ 0005_clients.sql ============
-- FlashDevis : carnet de clients. L'artisan ajoute un client sans devis, ou corrige son téléphone et son e-mail.
-- Les devis gardent leur copie du client (un document émis ne change pas) ; le carnet sert aux fiches et aux nouveaux devis.
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 200),
  adresse text not null default '' check (length(adresse) <= 300),
  email text not null default '' check (length(email) <= 200),
  telephone text not null default '' check (length(telephone) <= 40),
  maj_le timestamptz not null default now()
);
create unique index if not exists clients_unique on public.clients (user_id, lower(trim(nom)));
alter table public.clients enable row level security;
drop policy if exists "artisan gère ses clients" on public.clients;
create policy "artisan gère ses clients" on public.clients for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ============ 0006_push.sql ============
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

-- ============ 0007_notification_ouverture.sql ============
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

-- ============ 0008_notification_ouverture_repetee.sql ============
-- FlashDevis : notification « devis consulté » à chaque nouvelle consultation du client, une heure au moins entre deux notifications pour un même devis.
-- À coller dans le SQL Editor de Supabase après 0007_notification_ouverture.sql. On peut le relancer sans risque.
create or replace function public.reserver_notification_ouverture(p_jeton uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  update devis d set ouverture_notifiee_le = now()
  where d.jeton_signature = p_jeton and d.ouvertures > 0 and d.signature is null
    and (d.ouverture_notifiee_le is null or d.ouverture_notifiee_le < now() - interval '1 hour')
  returning jsonb_build_object('id', d.id, 'user_id', d.user_id, 'numero', d.numero, 'titre', d.titre, 'client', d.client->>'nom', 'ouvertures', d.ouvertures) into r;
  return r;
end $$;
revoke all on function public.reserver_notification_ouverture(uuid) from public, anon, authenticated;

-- ============ 0009_relances_auto.sql ============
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
