-- Musée 2006-2046 : comptes, collection, coins, propositions, visites.
-- Les inventions et les salles vivent dans le JSON de l'appli : ici, on ne garde que leur identifiant.
-- Coins et collection : lecture seule pour le navigateur, écriture par le serveur (clé secrète).

create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 2 and 30),
  cree_le timestamptz not null default now()
);

create table public.coins (
  profil_id uuid primary key references public.profils (id) on delete cascade,
  solde integer not null default 100 check (solde >= 0),
  dernier_tirage_gratuit timestamptz
);

create table public.collection (
  profil_id uuid not null references public.profils (id) on delete cascade,
  invention_id text not null check (char_length(invention_id) between 1 and 100),
  quantite integer not null default 1 check (quantite > 0),
  obtenue_le timestamptz not null default now(),
  primary key (profil_id, invention_id)
);

create table public.propositions (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid references public.profils (id) on delete set null,
  titre text not null check (char_length(titre) between 3 and 120),
  annee integer not null check (annee between 2006 and 2046),
  salle_id text not null check (char_length(salle_id) between 1 and 100),
  texte text not null check (char_length(texte) between 10 and 2000),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'publiee', 'refusee')),
  cree_le timestamptz not null default now()
);
create index propositions_auteur_idx on public.propositions (auteur_id);

create table public.visites (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid references public.profils (id) on delete cascade,
  theme text not null check (char_length(theme) between 2 and 120),
  duree_minutes integer not null check (duree_minutes between 5 and 240),
  public_vise text not null check (char_length(public_vise) between 2 and 60),
  invention_ids text[] not null check (cardinality(invention_ids) between 1 and 30),
  cree_le timestamptz not null default now()
);
create index visites_auteur_idx on public.visites (auteur_id);

-- À l'inscription : un profil et un porte-monnaie, sans jamais bloquer la création du compte.
create function public.creer_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  voulu text := left(btrim(coalesce(new.raw_user_meta_data ->> 'pseudo', '')), 30);
begin
  insert into public.profils (id, pseudo)
  values (new.id, case when char_length(voulu) >= 2 then voulu else 'visiteur-' || left(new.id::text, 8) end);
  insert into public.coins (profil_id) values (new.id);
  return new;
end;
$$;
revoke execute on function public.creer_profil() from public, anon, authenticated;

create trigger creer_profil_a_l_inscription
  after insert on auth.users
  for each row execute function public.creer_profil();

-- Droits : on retire tout, puis on donne le strict nécessaire.
alter table public.profils enable row level security;
alter table public.coins enable row level security;
alter table public.collection enable row level security;
alter table public.propositions enable row level security;
alter table public.visites enable row level security;

revoke all on public.profils, public.coins, public.collection, public.propositions, public.visites
  from anon, authenticated;
grant select, insert, update, delete
  on public.profils, public.coins, public.collection, public.propositions, public.visites
  to service_role;

grant select on public.profils, public.coins, public.collection to authenticated;
grant update (pseudo) on public.profils to authenticated;
grant select on public.propositions to anon, authenticated;
grant insert (auteur_id, titre, annee, salle_id, texte) on public.propositions to authenticated;
grant select, insert, update, delete on public.visites to authenticated;

create policy "lire son profil" on public.profils
  for select to authenticated using (id = (select auth.uid()));
create policy "modifier son profil" on public.profils
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "lire ses coins" on public.coins
  for select to authenticated using (profil_id = (select auth.uid()));

create policy "lire sa collection" on public.collection
  for select to authenticated using (profil_id = (select auth.uid()));

create policy "lire les propositions publiées" on public.propositions
  for select to anon, authenticated using (statut = 'publiee');
create policy "lire ses propositions" on public.propositions
  for select to authenticated using (auteur_id = (select auth.uid()));
create policy "proposer une invention" on public.propositions
  for insert to authenticated with check (auteur_id = (select auth.uid()) and statut = 'en_attente');

-- La page /visites/<id>, ouverte par lien, lit la visite côté serveur.
create policy "gérer ses visites" on public.visites
  for all to authenticated using (auteur_id = (select auth.uid())) with check (auteur_id = (select auth.uid()));
