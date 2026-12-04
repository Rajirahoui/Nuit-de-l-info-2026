# Kaizen : un point toutes les 2 heures

Défi Toyota (TPS) : 5 minutes en équipe pour noter ce qui a freiné, une amélioration concrète, et qui s'en charge. Un commit par point.

| Heure | Ce qui a freiné | Amélioration | Qui |
|---|---|---|---|
| 19h (rattrapé à 20h, à relire au point de 21h) | Le repo appli est resté vide jusqu'à 20h : personne ne pouvait pousser de code. | `main` initialisé (Next.js + TS), mis en ligne sur Vercel, CI lint + tests + couverture. | Raji |
| 19h | La maquette (#6) a dépassé le jalon de 18h : le front attend. | Le front part sur la maquette en l'état ; la maquette se finit en parallèle. | à décider à 21h |
| 19h | Trois tâches ont deux personnes dessus (#9, #13, #28) : risque de conflits dans les mêmes fichiers. | Une tâche, une personne : les binômes se répartissent les fichiers ou se scindent en deux tâches. | à décider à 21h |
| 21h | | | |
| 23h (proposé par Aya, à valider au point de 1h) | Le déploiement pré-prod est resté bloqué de 22h33 à minuit : `deploiement.yml` n'était plus du YAML valide, et chaque push créait un run en échec sans que personne ne le voie. | Valider les workflows avec un parseur YAML avant de pousser ; regarder l'onglet Actions après chaque fusion. Corrigé (PR #39). | Aya |
| 23h (proposé) | Quality Gate rouge au scan Toyota de 23h04 (couverture du nouveau code sous 80 %) : inéligibles au leaderboard pendant une heure. | Tester la page serveur avec l'écran, pas seulement la logique ; vérifier la gate de la PR avant de fusionner. Repassée au vert (PR #46). | Aya |
| 23h (proposé) | Deux personnes ont codé la même tâche en parallèle (#28) sans le savoir. | Un commentaire sur l'issue avant de commencer une tâche en renfort ; `/point` avant de prendre une tâche. | toute l'équipe |
| 1h (fait à 2h45, proposé par Johan) | Quality Gate de `main` rouge de 1h08 à 1h26 : le moteur 3D (`.js`) est arrivé sans tests ; les exclusions de #72 ne jouaient que sur les PR, et le règlement TPS interdit toute exclusion SonarCloud. | Chaque zone ou fonction 3D arrive avec ses tests ; la couverture mesure aussi les `.js`, sans exclusion (fait, dark-brain#103). | Lucien |
| 1h (proposé) | La #97 a été codée en double (Raji et Johan), malgré la règle du point de 23h. | S'assigner l'issue ET y écrire « je la prends » avant de coder ; relire les commentaires de l'issue avant de commencer. Résolu par commentaire, PR #62 fusionnée. | toute l'équipe |
| 1h (proposé) | Tests PGlite rouges au hasard sur l'usine TPS (délai de préparation dépassé), alors qu'ils passent seuls. | Délai de préparation porté à 30 s (#106, PR #71). | Maxence |
| 1h (proposé) | Après deux fusions rapprochées, la pré-prod a d'abord servi le commit précédent : la fusion semblait « en ligne » sans l'être. | Après une fusion, vérifier `/api/version` de la pré-prod avant d'annoncer que c'est en ligne. | toute l'équipe |
| 3h (fait à 3h02, proposé par Johan) | Le point Kaizen de 1h est arrivé avec 2 h de retard ; et comme la sonde ne vérifie que toutes les 15 min, l'alerte est restée ouverte après le commit. | Rappel à xx:30 pour le point suivant ; après le commit, « Vérifier maintenant » sur la sonde Kaizen du monitoring. | Johan |
| 3h (proposé) | #97 (PR #62) et #98 (PR #64) modifiaient en même temps les mêmes fichiers de la boutique : conflit assuré pour la seconde. | Annoncer l'ordre de fusion dans l'issue dès qu'une PR touche des fichiers déjà en cours ailleurs ; la seconde récupère `main` après la première. | toute l'équipe |
| 3h (proposé) | En vérifiant l'accessibilité en vrai navigateur, Chrome sans écran a planté quand le musée 3D tournait longtemps. | Tester page par page avec un navigateur neuf ; le musée 3D sans WebGL bascule bien sur la vue liste (37 œuvres au clavier). | Johan |
| 5h | | | |
| 5h (proposé par Glody à 4h) | Les liens du MCP sortaient en `http` en préprod : le repli https n'était couvert que par des tests unitaires, et Next remplit lui-même `X-Forwarded-Proto`. | Après une fusion qui change une réponse publique, l'essayer sur la préprod (curl ou navigateur), pas seulement en test. Corrigé (PR #75). | Glody |
| 5h (proposé par Glody à 4h) | La PR #83 (sécurité du MCP) était rouge pour un seul bug Sonar (`sort()` sans comparateur), alors que tests et couverture étaient bons. | Gate rouge : ouvrir d'abord les issues de la PR sur SonarCloud, la cause tient souvent en une ligne. Corrigé à la reprise (PR #86). | toute l'équipe |
