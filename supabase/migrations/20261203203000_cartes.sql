-- Cartes et coins : chaque opération est atomique et réservée au serveur (clé secrète).

create function public.bouger_coins(p_profil uuid, p_montant integer) returns integer
language plpgsql set search_path = '' as $$
declare
  nouveau integer;
begin
  update public.coins set solde = solde + p_montant
  where profil_id = p_profil and solde + p_montant >= 0
  returning solde into nouveau;
  if not found then raise exception 'coins_insuffisants'; end if;
  return nouveau;
end;
$$;

create function public.ajouter_carte(p_profil uuid, p_invention text, p_bonus integer) returns integer
language plpgsql set search_path = '' as $$
declare
  nombre integer;
begin
  insert into public.collection as c (profil_id, invention_id) values (p_profil, p_invention)
  on conflict (profil_id, invention_id) do update set quantite = c.quantite + 1
  returning c.quantite into nombre;
  if p_bonus > 0 then perform public.bouger_coins(p_profil, p_bonus); end if;
  return nombre;
end;
$$;

create function public.retirer_carte(p_profil uuid, p_invention text) returns integer
language plpgsql set search_path = '' as $$
declare
  reste integer;
begin
  select quantite - 1 into reste from public.collection
  where profil_id = p_profil and invention_id = p_invention for update;
  if not found then raise exception 'carte_absente'; end if;
  if reste = 0 then
    delete from public.collection where profil_id = p_profil and invention_id = p_invention;
  else
    update public.collection set quantite = reste where profil_id = p_profil and invention_id = p_invention;
  end if;
  return reste;
end;
$$;

create function public.acheter_carte(p_profil uuid, p_invention text, p_prix integer) returns integer
language plpgsql set search_path = '' as $$
declare
  nouveau integer;
begin
  if p_prix <= 0 then raise exception 'montant_invalide'; end if;
  nouveau := public.bouger_coins(p_profil, -p_prix);
  perform public.ajouter_carte(p_profil, p_invention, 0);
  return nouveau;
end;
$$;

revoke execute on function
  public.bouger_coins(uuid, integer),
  public.ajouter_carte(uuid, text, integer),
  public.retirer_carte(uuid, text),
  public.acheter_carte(uuid, text, integer)
  from public, anon, authenticated;
grant execute on function
  public.bouger_coins(uuid, integer),
  public.ajouter_carte(uuid, text, integer),
  public.retirer_carte(uuid, text),
  public.acheter_carte(uuid, text, integer)
  to service_role;
