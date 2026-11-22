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
