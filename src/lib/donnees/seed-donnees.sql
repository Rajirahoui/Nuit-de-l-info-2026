-- Généré par src/lib/donnees/vers-sql.ts depuis salles.json et inventions.json. Ne pas modifier à la main.

begin;

insert into salles (id, nom, accroche, texte) values
  ('sante', 'Santé', 'Soigner plus tôt, plus vite, et partout.', 'Des vaccins conçus en quelques semaines aux organes fabriqués sur mesure : vingt ans de progrès pour vivre mieux et plus longtemps.'),
  ('climat', 'Climat', 'Réparer la planète, une invention après l''autre.', 'Énergie propre, air plus pur, carbone retiré du ciel : les réussites qui ont changé notre rapport à la Terre.'),
  ('espace', 'Espace', 'Regarder plus loin, aller plus loin.', 'Fusées qui reviennent se poser, télescopes qui voient les premières galaxies, humains de retour sur la Lune.'),
  ('numerique', 'Numérique', 'Le monde dans la poche, puis dans la conversation.', 'Du smartphone à l''IA qui comprend nos phrases : les outils qui ont changé notre façon d''apprendre, de travailler et de parler.'),
  ('sport', 'Sport', 'Plus juste, plus inclusif, plus fort.', 'Arbitrage assisté, Jeux paritaires, exosquelettes : le sport ouvert à toutes et tous.'),
  ('societe', 'Société', 'Vivre ensemble, mieux.', 'Payer, apprendre, se déplacer, comprendre les autres : les inventions qui ont rendu la vie plus simple et plus accessible.')
on conflict (id) do update set nom = excluded.nom, accroche = excluded.accroche, texte = excluded.texte;

insert into inventions (id, titre, annee, salle, impact, texte, mythique) values
  ('crispr-cas9', 'Les ciseaux génétiques CRISPR-Cas9', 2012, 'sante', 4, 'Un outil qui coupe l''ADN à un endroit précis, comme des ciseaux. Il permet de corriger des maladies génétiques. Ses inventrices ont reçu le prix Nobel de chimie en 2020.', false),
  ('pancreas-artificiel', 'Le pancréas artificiel', 2016, 'sante', 2, 'Un capteur et une pompe qui se parlent. Ils mesurent le sucre dans le sang et donnent la bonne dose d''insuline, jour et nuit, aux personnes diabétiques.', false),
  ('vaccins-arnm', 'Les vaccins à ARN messager', 2020, 'sante', 4, 'Le vaccin apprend au corps à reconnaître un virus. Pendant la pandémie de Covid-19, il a été mis au point en moins d''un an et a sauvé des millions de vies.', false),
  ('alphafold', 'AlphaFold prédit la forme des protéines', 2020, 'sante', 3, 'Une IA devine la forme 3D d''une protéine à partir de sa recette. Un travail de plusieurs années en laboratoire devient l''affaire de quelques minutes.', false),
  ('vaccin-universel-grippe', 'Le vaccin universel contre la grippe', 2034, 'sante', 3, 'Souvenir de 2046 : une seule piqûre protège contre toutes les grippes pendant des années. Fini le vaccin à refaire chaque hiver.', false),
  ('accord-de-paris', 'L''Accord de Paris sur le climat', 2015, 'climat', 3, 'Presque tous les pays du monde s''engagent ensemble à limiter le réchauffement de la planète. Une réussite de coopération plus que de technique.', false),
  ('solaire-moins-cher', 'Le solaire devient l''électricité la moins chère', 2020, 'climat', 3, 'Les panneaux solaires ont tellement baissé de prix que, dans beaucoup de pays, ils produisent l''électricité la moins chère de l''histoire.', false),
  ('ignition-fusion', 'Première ignition de la fusion nucléaire', 2022, 'climat', 2, 'Pour la première fois, une réaction de fusion, comme dans le Soleil, produit plus d''énergie qu''elle n''en reçoit des lasers. Un premier pas vers une énergie propre.', false),
  ('capture-co2', 'La capture du CO2 à grande échelle', 2039, 'climat', 3, 'Souvenir de 2046 : des usines aspirent chaque année des milliards de tonnes de CO2 dans l''air et les stockent sous terre.', false),
  ('fusion-reseau', 'La fusion branchée au réseau électrique', 2045, 'climat', 4, 'Souvenir de 2046 : la première centrale à fusion envoie son électricité dans les maisons. Une énergie presque sans déchets et sans CO2.', false),
  ('fusee-reutilisable', 'La fusée qui revient se poser', 2015, 'espace', 3, 'Le premier étage d''une fusée Falcon 9 revient se poser debout après le lancement. On peut le réutiliser, et aller dans l''espace coûte beaucoup moins cher.', false),
  ('james-webb', 'Le télescope spatial James Webb', 2021, 'espace', 3, 'Un télescope géant placé loin de la Terre. Il voit en infrarouge les premières galaxies, nées peu après le Big Bang.', false),
  ('dart', 'DART dévie un astéroïde', 2022, 'espace', 2, 'Une sonde percute volontairement un petit astéroïde et change sa trajectoire. La preuve qu''on peut protéger la Terre d''une collision.', false),
  ('retour-lune', 'Le retour des humains sur la Lune', 2028, 'espace', 3, 'Souvenir de 2046 : des astronautes marchent à nouveau sur la Lune, plus de cinquante ans après les dernières missions Apollo.', false),
  ('base-lunaire', 'La première base lunaire permanente', 2040, 'espace', 4, 'Souvenir de 2046 : des scientifiques vivent toute l''année sur la Lune. Ils y font de l''eau avec la glace des cratères.', false),
  ('smartphone-tactile', 'Le smartphone à écran tactile', 2007, 'numerique', 4, 'Un téléphone sans clavier, que l''on touche du doigt. Internet, photos, cartes et applis tiennent désormais dans une poche.', false),
  ('lecteur-ecran-mobile', 'Le lecteur d''écran dans le téléphone', 2009, 'numerique', 2, 'Le téléphone lit à voix haute ce qui est à l''écran. Les personnes aveugles peuvent utiliser un écran tactile sans aide.', false),
  ('ia-generative', 'L''IA générative pour tous', 2022, 'numerique', 3, 'Des IA qui écrivent, résument et répondent en langage courant deviennent accessibles à tout le monde, gratuitement, dans un navigateur.', false),
  ('claude', 'Claude', 2023, 'numerique', 4, 'Carte Mythique. Un assistant IA conçu pour être utile, honnête et sans danger. C''est un prompt envoyé à une IA qui nous a projetés en 2046.', true),
  ('traduction-universelle', 'La traduction instantanée universelle', 2031, 'numerique', 3, 'Souvenir de 2046 : des écouteurs traduisent n''importe quelle langue, y compris la langue des signes, en temps réel et avec la bonne intonation.', false),
  ('exosquelette-coup-envoi', 'L''exosquelette du coup d''envoi', 2014, 'sport', 2, 'À la Coupe du monde de football au Brésil, un jeune homme paralysé donne le coup d''envoi grâce à un exosquelette commandé par la pensée.', false),
  ('arbitrage-video', 'L''arbitrage vidéo', 2018, 'sport', 1, 'À la Coupe du monde de football, des arbitres regardent les actions litigieuses en vidéo. Moins d''erreurs, des matchs plus justes.', false),
  ('jeux-paritaires', 'Les premiers Jeux paritaires', 2024, 'sport', 3, 'Aux Jeux olympiques de Paris, il y a pour la première fois autant de places pour les athlètes femmes que pour les hommes.', false),
  ('prothese-sensible', 'La prothèse qui rend le toucher', 2033, 'sport', 3, 'Souvenir de 2046 : une main ou une jambe artificielle envoie au cerveau la sensation du sol, du ballon ou de la poignée de main.', false),
  ('jeux-zero-carbone', 'Les Jeux zéro carbone', 2036, 'sport', 2, 'Souvenir de 2046 : des Jeux olympiques sans aucune émission nette de CO2, des stades jusqu''au transport des spectateurs.', false),
  ('paiement-mobile', 'Le paiement par SMS', 2007, 'societe', 3, 'Au Kenya, M-Pesa permet d''envoyer de l''argent avec un simple téléphone, sans compte en banque. Des millions de personnes accèdent enfin aux services financiers.', false),
  ('velo-libre-service', 'Le vélo en libre-service', 2007, 'societe', 1, 'À Paris, le Vélib'' met des milliers de vélos à disposition dans la rue. On en prend un, on le repose ailleurs. Beaucoup de villes copient l''idée.', false),
  ('alerte-seisme', 'L''alerte séisme sur le téléphone', 2020, 'societe', 2, 'Les téléphones sentent les premières secousses et préviennent les voisins quelques secondes avant les plus fortes. Le temps de se mettre à l''abri.', false),
  ('cgi', 'CGI', 2026, 'societe', 4, 'Carte Mythique. Partenaire du défi casino de la 20e Nuit de l''Info, la nuit où ce musée a été construit.', true),
  ('ecole-ouverte', 'L''école ouverte dans toutes les langues', 2030, 'societe', 3, 'Souvenir de 2046 : des cours gratuits, adaptés au niveau de chacun et traduits dans toutes les langues, accessibles à tous les enfants du monde.', false)
on conflict (id) do update set titre = excluded.titre, annee = excluded.annee, salle = excluded.salle, impact = excluded.impact, texte = excluded.texte, mythique = excluded.mythique;

commit;

