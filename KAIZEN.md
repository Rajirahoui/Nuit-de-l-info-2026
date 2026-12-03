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
| 1h | | | |
| 3h | | | |
| 5h | | | |
