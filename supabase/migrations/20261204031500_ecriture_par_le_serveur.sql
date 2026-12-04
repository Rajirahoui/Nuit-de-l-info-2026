-- Visites et propositions : écrites par le serveur seulement (clé secrète), comme les coins et la collection.
-- Aucun écran de l'appli n'écrit dans ces tables avec le compte du joueur : elles passent par le serveur MCP,
-- qui modère les textes (pas de lien, de HTML ni de coordonnées) et borne les longueurs. Les droits d'écriture
-- laissés au navigateur contournaient cette modération : on les retire, on garde la lecture.

revoke insert, update, delete on public.visites from authenticated;
revoke insert on public.propositions from authenticated;
-- Le droit d'insérer avait été donné colonne par colonne : on le retire de la même façon.
revoke insert (auteur_id, titre, annee, salle_id, texte) on public.propositions from authenticated;

-- Les règles suivent les droits : plus de règle d'écriture pour le navigateur.
drop policy if exists "gérer ses visites" on public.visites;
create policy "lire ses visites" on public.visites
  for select to authenticated using (auteur_id = (select auth.uid()));

drop policy if exists "proposer une invention" on public.propositions;
