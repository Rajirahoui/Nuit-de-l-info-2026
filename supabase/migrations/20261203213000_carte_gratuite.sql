-- Carte gratuite : un tirage par intervalle et par joueur. Réserver le tirage et donner la carte se font
-- dans la même transaction : deux clics simultanés ne peuvent pas passer tous les deux.

create function public.tirer_carte_gratuite(p_profil uuid, p_invention text, p_intervalle integer) returns integer
language plpgsql set search_path = '' as $$
begin
  if p_intervalle <= 0 then raise exception 'intervalle_invalide'; end if;
  update public.coins set dernier_tirage_gratuit = now()
  where profil_id = p_profil
    and (dernier_tirage_gratuit is null or dernier_tirage_gratuit <= now() - make_interval(secs => p_intervalle));
  if not found then raise exception 'trop_tot'; end if;
  return public.ajouter_carte(p_profil, p_invention, 0);
end;
$$;

revoke execute on function public.tirer_carte_gratuite(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.tirer_carte_gratuite(uuid, text, integer) to service_role;
