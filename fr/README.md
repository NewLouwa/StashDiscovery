# Stash Discovery 0.9.8

[English](../README.md)

Carrousels personnalisés, scènes similaires, tirage pondéré et bilan de visionnage pour Stash. Si le suivi d’activité est actif, le lecteur web natif compte une vue après cinq minutes ou à 80 % pour une vidéo plus courte. Le journal de sessions facultatif est commun à toute l’instance et désactivé par défaut.

## Jamais commencées uniquement

Cette option est active par défaut pour chaque profil, y compris les anciens. Décoche-la dans **Réglages** ou **Pour toi** pour autoriser les reprises dans ce profil. L’accueil, Pour toi, les scènes similaires et les deux listes de l’API v1 écartent toute scène avec une lecture, une durée lue ou une position de reprise positive, une date de dernière lecture ou un historique non vide. Si les données nécessaires manquent, la liste peut rester vide. Les listes courtes ne sont jamais complétées avec des scènes commencées. Les seuils de visionnage restent applicables à l’apprentissage.

À chaque synchronisation, Discovery actualise l’indicateur de lecture avant d’afficher les résultats. Le modèle des combinaisons reste en mémoire dans l’onglet tant que les fréquences et les signaux utilisés restent identiques. Vider le cache efface aussi ce modèle.

## Liens adaptatifs et combinaisons de tags

Dans **Réglages → Préférences indirectes**, les liens entre acteurs et studios utilisent une fréquence ajustée. Le calcul passe progressivement de la fréquence linéaire à sa racine carrée selon le nombre de scènes de la source. Une seule scène garde la fréquence initiale. Les plafonds et la réduction des petits échantillons restent actifs. Les liens vers les tags conservent le calcul précédent.

Les vues qualifiées, les notes des scènes et les O activés dans le profil servent à apprendre des paires et des trios. Il faut deux scènes positives distinctes pour une paire et trois pour un trio. Une note basse réduit les points. Les tags répandus ont moins de poids. Sur les scènes très renseignées, l’apprentissage des combinaisons retient au maximum vingt tags récurrents parmi les plus rares. Le classement individuel des tags utilise toujours tous les tags admissibles.

Seule la meilleure combinaison complète apporte un bonus à une vidéo, plafonné à 0,3 point avant pondération de la catégorie par défaut. La similarité exige que la combinaison soit commune aux deux scènes. **Mes goûts** affiche les dix premières combinaisons et **Pourquoi cette scène ?** indique la correspondance. Pour retrouver le classement de la v0.9.6, désactive les liens adaptatifs et règle les combinaisons sur zéro.

## Préférences indirectes

Dans **Réglages → Préférences indirectes**, règle les quatre plafonds par profil. Les acteurs influencent les tags à 25 % et les studios à 15 %. Les studios influencent les acteurs à 20 % et les tags à 20 %. Mets les quatre valeurs à zéro pour retrouver le calcul précédent. **Mes goûts** indique les points ajoutés. Ces préférences alimentent les carrousels, les recommandations, la similarité pondérée et les thèmes compatibles.

Seul le plus fort signal positif explicite de chaque acteur ou studio sert de départ (préférence locale, cœur Stash pondéré ou note individuelle pondérée). Aucune propagation en cascade. Le calcul multiplie ce signal par le taux et par la fréquence de l’association parmi les scènes admissibles de la source, avec trois scènes ajoutées au dénominateur pour atténuer les petits échantillons. Les acteurs admissibles se partagent le crédit d’une scène du studio. Le bonus des tags est multiplié par la proportion de scènes admissibles qui ne portent pas ce tag. Les contributions cumulées sont plafonnées par lien et par cible. Seul le meilleur bonus par catégorie s’ajoute à une recommandation. Les exclusions restent prioritaires.

## Favoris et notes Stash

Dans **Réglages → Pondération du profil**, règle les favoris Stash (10/10), les notes des acteurs (8/10) et des studios (7/10). Zéro désactive le signal. Tes autres réglages sont conservés. **Mes goûts** détaille les points individuels avant pondération de la catégorie. **Pourquoi cette scène ?** indique les critères correspondants.

À chaque synchronisation, Discovery lit les cœurs des tags, acteurs et studios et les notes des acteurs et studios sans les écrire dans le cache persistant. Clique sur **Actualiser** après une modification dans Stash. Un cœur par catégorie peut contribuer au score d’une scène. Quand une préférence locale compte déjà, elle remplace le bonus du même cœur. Les exclusions restent prioritaires. Les notes des acteurs admissibles et notés sont moyennées après conversion selon le même barème que les scènes. Le mode mixte inclut les cœurs et les notes explicites du studio. Le mode tags reste limité aux tags. La similarité pondère les critères partagés et distincts. Ces règles s’appliquent aussi aux listes fournies aux thèmes.

## Scènes similaires sur les fiches vidéo

Dans **Découverte → Réglages → Profil actif**, coche **Afficher les scènes similaires sur les fiches vidéo**. Ce réglage est désactivé par défaut et conservé dans ce navigateur pour chaque profil. Sous le lecteur et les détails, les cartes natives apparaissent par groupes de douze. **Afficher plus** ajoute le groupe suivant. La grille utilise le classement de **Scènes similaires**, les exclusions et le filtre de lecture du profil. La vidéo ouverte ne figure jamais dans les résultats. La synchronisation démarre à proximité de la grille.

## Notes et O

Dans **Réglages → Pondération du profil**, règle séparément les notes des scènes (8/10 par défaut) et les O (0/10 par défaut). Le niveau 0 désactive le signal. Les deux utilisent les données communes de Stash, indépendamment de l’apprentissage par lectures. **Mes goûts** indique combien de scènes notées ont des métadonnées.

Les notes supérieures à 50/100 favorisent la scène et ses critères. Les notes inférieures les pénalisent. Une note de 50 ou une note absente est neutre. Les notes de 3, 4 et 5 étoiles apportent 70 %, 85 % et 100 % du signal positif. Les valeurs intermédiaires suivent une interpolation linéaire. Après partage, le bonus des O utilise log(1 + cumul) rapporté au maximum logarithmique de la catégorie. Le Wrapped conserve les nombres réels. Chaque O ajoute du poids aux tags et au studio. Les acteurs retenus se partagent la contribution. Les exclusions restent prioritaires. Le poids de chaque signal est plafonné par catégorie. Les éléments communs aux scènes similaires sont évalués avec une intersection et une union pondérées. Une note basse de la candidate réduit aussi le résultat. Sans critère commun, aucune similarité. La note directe fonctionne même sans métadonnées.

**Bilan → Activité O** donne les records, les trois classements, les habitudes par heure et jour, le calendrier et les favoris mensuels. Choisis une année pour lancer un bilan O annuel. Le calendrier et les favoris mensuels présentent la dernière année avec des dates si aucune année n’est sélectionnée. L’historique complet inclut les O dans le Wrapped sauf si tu décoches la case. Les périodes du journal ne les incluent pas. Chaque écran dure dix secondes, sauf la dernière carte qui reste affichée. La note de musique active une bande-son locale facultative.

Discovery lit les compteurs et dates O des scènes directement dans Stash. Aucune dépendance à Insights. Aucun O ne crée de vue. Les compteurs sans date figurent dans les totaux et classements globaux uniquement. Heure locale, semaines du lundi au dimanche, série active si le dernier jour est aujourd’hui ou hier. Les notes et les données O restent en mémoire, hors du cache IndexedDB de Discovery.

## Wrapped

Retrouve tes tags, acteurs et studios préférés, ton temps de visionnage et l’évolution de tes goûts dans un bilan animé.

![Wrapped en français avec trois classements, temps de visionnage et évolution des goûts](../docs/wrapped-fr.gif)

*Démonstration accélérée sur 24 scènes fictives dans un Stash Docker isolé.*

Ouvre **Discovery → Bilan → Lancer mon bilan**. Utilise les flèches, un balayage horizontal ou les boutons. Espace met en pause et Échap ferme le bilan. Si la réduction des animations est active, le bilan démarre en pause.

Le temps et les trois tops 10 suivent la période sélectionnée. L’historique utilise le temps cumulé et les scores d’affinité. Les périodes du journal utilisent le temps enregistré. Le graphique de rythme compte les lectures datées par intervalle UTC. Les tendances comparent les deux moitiés de la plage de dates observée. Elles montrent jusqu’à quatre entrées par catégorie selon leur part la plus élevée. Seules les lectures renseignées pour cette catégorie entrent dans le dénominateur. Les acteurs se partagent le poids d’une lecture. Plusieurs tags peuvent chacun recevoir le poids complet.

Les dates historiques sont estimées à partir des trois dernières dates par scène, dans la limite du nombre de lectures qualifiées. Le journal utilise les jours des sessions qualifiées. Sans données dans les deux moitiés, la comparaison correspondante est omise.

## Interface pour les thèmes

Dans le navigateur, vérifie `window.StashDiscovery?.version === 1`. Écoute `stash-discovery:ready` si le thème démarre en premier et `stash-discovery:profile` pour recalculer après un changement de profil. La grille native reste facultative et indépendante.

`await window.StashDiscovery.getSceneRecommendations(sceneId, {limit: 12, signal})` renvoie `{sceneId, similar, forYou}`. Les deux tableaux contiennent uniquement des objets `{id, score}` dans l’ordre de présentation. Les identifiants sont des chaînes. La limite vaut de 1 à 48 par section. Le signal AbortSignal est facultatif. Une scène inaccessible ou une synchronisation impossible entraîne un rejet. Les scores de similarité et du mode mixte ont des échelles différentes. Les listes excluent la scène ouverte et ne se recoupent pas. Les résultats personnalisés sans score positif sont omis.

Pour remplacer la grille sur une seule fiche, appelle `const release = window.StashDiscovery.claimScenePage(sceneId)` au montage. Annule la requête et appelle `release()` au démontage ou en cas d’échec. Un second thème ne peut pas réserver la même fiche.

## Installation et mise à jour

1. Dans **Paramètres → Plugins → Plugins disponibles**, ajoute une seule fois la source **NewLouwa**. Si la source existe déjà, conserve son chemin local.

   `https://newlouwa.github.io/Stash-Plugins/index.yml`

2. Sélectionne **Stash Discovery** et installe-le. Pour les mises à jour, recherche les nouvelles versions depuis la même source et sélectionne Discovery.
3. Actualise le navigateur, ouvre **Discovery** dans la grille des catégories et sélectionne **Français** dans **Language**.

**Installation manuelle de secours** — Extrais [discovery-0.9.8.zip](https://github.com/NewLouwa/StashDiscovery/releases/download/v0.9.8/discovery-0.9.8.zip) directement dans `config/plugins/discovery/`, recharge les plugins puis le navigateur. Pour passer d’une installation manuelle au gestionnaire, sauvegarde et déplace d’abord le dossier manuel hors du répertoire des plugins. Laisse le journal en place. Conserve le même identifiant et évite les doublons.

L’enregistrement des sessions nécessite `python3` avec le module standard sqlite3 sur le serveur Stash. Les deux sont inclus dans l’image Docker officielle Stash v0.32.1 testée. L’enregistrement est désactivé par défaut.

![Bilan Discovery sur données fictives dans une instance Docker isolée](../docs/recap-fr.png)

## Rotation et compteur de vues

À chaque ouverture, les quatre carrousels se partagent les scènes sans répéter un identifiant. Le tirage sans remise utilise les scores du profil comme poids. À priorité de lecture et de correspondance égale, les scènes absentes de l’affichage précédent passent en premier. Les filtres restent actifs. Un groupe restreint peut afficher moins de douze cartes ou réutiliser des scènes après rechargement. Les identifiants du dernier tirage restent dans le stockage de session de l’onglet pour la rotation et « Voir tout ». Vider le cache les efface aussi dans cet onglet.

Dans le lecteur web natif de Stash 0.32.1 avec le suivi actif, Discovery applique au compteur automatique un seuil de 80 % de la durée pour les vidéos de moins de cinq minutes, et de 300 secondes dans les autres cas, y compris si la durée est inconnue. Le lecteur mesure les secondes entières de lecture. Pour une vidéo de deux minutes, la vue compte à 96 secondes. Le temps lu et la reprise restent enregistrés avant le seuil. Une pause conserve le compteur de la session, un saut ne rapporte pas de temps et une nouvelle session démarre à zéro. Une seule vue par session. Le suivi désactivé reste désactivé. Les autres clients, lecteurs externes et ajouts manuels ne sont pas contrôlés. Après une mise à jour de Stash, vérifier la compatibilité du lecteur.

Pour les recommandations et les filtres, le nombre de vues estimé est limité à la fois par le compteur Stash et par le nombre de fois où le temps cumulé atteint le seuil de la vidéo. Sans temps enregistré ou sans vue comptée, la contribution est nulle. Ce calcul ne permet pas de retrouver la durée de chaque ancienne lecture. La base historique reste intacte.

## Modes de classement

Quatre carrousels sont affichés. En haut, le mixte classe toute la bibliothèque avec les poids des tags et acteurs, sans sélection. Il privilégie les résultats non lus avec un score positif. En l’absence de correspondance, il propose des découvertes parmi les vidéos autorisées. « Voir tout » ouvre la même liste sans modifier le profil. Le sélecteur placé dessous contrôle les trois rangées suivantes, par genre, par acteur et par studio.

Dans Découverte, **Recommandations** filtre les résultats par titre ou identifiant. Ouvre « Pourquoi cette scène ? » pour afficher les critères. **Scènes similaires** compare une vidéo de référence. **Mes goûts** affiche les poids du top 10 et les genres à ignorer. **Réglages** regroupe les profils, les pondérations, les favoris, les exclusions et le cache.

- **Mixte** est le choix par défaut, y compris pour les anciens profils sans mode enregistré. Il combine tous les tags et acteurs admissibles selon les poids du profil.
- **Tags pondérés** utilise tous les tags admissibles. Les tags favoris ajoutent toujours des points.
- **Classique** utilise toutes les catégories actives, studios compris, comme en v0.4.3. La similarité reste calculée séparément sur les métadonnées.

Le poids des vues est réglable par profil et vaut 5/10 par défaut. Tous les éléments admissibles participent au calcul. Seul l’affichage des tops se limite à dix. Les acteurs se partagent les contributions. Les scènes exclues ne contribuent pas. Pour chaque catégorie et signal, le plugin divise les points par leur maximum absolu et applique le poids du profil divisé par dix. Les notes utilisent v / (1 + |v|) après cumul et les O utilisent log(1 + cumul). Les vues tiennent compte de la durée et de la récence. Le carrousel additionne les signaux actifs pour classer les groupes après les favoris.

Dans Découverte, ouvre **Mes goûts** pour voir les listes ou ignorer plusieurs valeurs du champ de genre de Stash. Par défaut aucune n’est ignorée. « Non renseigné » se coche séparément. Les acteurs ignorés ne contribuent ni au classement, ni à la similarité, ni à la pondération des acteurs proposés. Ils restent recherchables et leurs vidéos restent éligibles. Les exclusions explicites continuent à bloquer les scènes. Le genre provient de Stash et figure dans le dictionnaire local.

## Recommandations sur l’accueil

Utilise les flèches latérales du carrousel Stash ou balaie sur un écran tactile. « Voir tout » ouvre Découverte avec le filtre du genre, de l’acteur ou du studio sélectionné. « Retirer le filtre » revient à la liste complète. Les commandes et leur traduction suivent les réglages natifs de Stash.

Le widget et la page Découverte utilisent la carte native SceneCard de Stash. Le client Apollo de Stash charge les données des cartes affichées. Les actions, aperçus et informations visibles dépendent de l’interface Stash installée. La page Découverte conserve les explications et le bouton de similarité sous chaque carte. Testé avec Stash 0.32.1.

Le widget au-dessus des rubriques natives utilise le profil actif de Discovery. Le carrousel **Par genre** (tags des scènes) apparaît au-dessus de **Par acteur**. Chaque rangée possède sa propre recherche, sa sélection et ses flèches. Recherche un nom puis clique sur une pastille. Le widget affiche jusqu’à 12 catégories à la fois. Il privilégie les favoris, puis les affinités de lecture si elles sont activées, puis la taille du groupe. Il propose jusqu’à 12 vidéos classées dans le carrousel natif de Stash, en priorité celles sans lecture ni temps enregistré. Clique sur une vidéo pour ouvrir sa fiche. Dans Discovery, tu peux changer de profil, de préférences, d’exclusions ou désactiver l’apprentissage. Les compteurs sont communs aux profils.

## Influence des lectures

Voir les [réglages du suivi d’activité de Stash](https://docs.stashapp.cc/in-app-manual/interface/#activity-tracking).

La moyenne estimée correspond au temps cumulé divisé par la durée du premier fichier et par le nombre de lectures (au minimum un), avec un plafond de 100 %. Les données disponibles ne détaillent ni les segments distincts visionnés ni la durée de chaque lecture. Les répétitions, lectures partielles, compteurs manuels ou fichiers multiples peuvent fausser la moyenne. La position de reprise est ignorée.

| Moyenne estimée | Contribution | Ancienneté de chaque lecture | Coefficient |
|---|---:|---|---:|
| Moins de 5 % | 0 | Moins de 7 jours | 1 |
| De 5 à moins de 20 % | 0,1 | De 7 à moins de 30 jours | 0,85 |
| De 20 à moins de 50 % | 0,4 | De 30 à moins de 90 jours | 0,65 |
| De 50 à moins de 80 % | 0,8 | De 90 à moins de 180 jours | 0,45 |
| Au moins 80 % | 1 | Au moins 180 jours | 0,25 |

Ces deux barèmes sont indépendants. Le plugin multiplie la contribution par la somme des coefficients des trois dernières lectures au maximum. Sans date, aucune décote. Décoche **Apprendre de mes lectures** pour retirer ces contributions. La similarité reste fondée sur les métadonnées.

## Profils et classement

Les profils de la v0.1 conservent leurs réglages. **Pondération du profil** s’applique aux deux modes. Les poids par défaut sont de 5 pour les tags, 3 pour les acteurs et 2 pour les studios. Choisis une valeur de 0 à 10 ou rétablis les poids par défaut du profil actif. À zéro, la catégorie ne rapporte aucun point. Les exclusions restent toujours actives. Si tous les poids sont nuls, les recommandations sont à égalité et aucune scène similaire ne ressort.

Ouvre **Préférences et exclusions**, choisis une catégorie puis filtre par nom. La liste affiche jusqu’à 100 résultats à la fois. Tu peux favoriser ou exclure chaque entrée. Les cartes distinguent tes choix des correspondances liées aux lectures, catégorie par catégorie.

- **Classique** attribue quatre points par correspondance favorisée. Si l’historique est actif, chaque scène apporte jusqu’à trois lectures à chacun de ses tags, acteurs et studio. Dans chaque catégorie, le plugin divise les totaux par le plus élevé et additionne les valeurs correspondantes, dans la limite du poids des vues divisé par dix par catégorie. Il multiplie chaque score par son poids, additionne le tout et divise par cinq. Une scène lue peut contribuer à son score. **Jamais commencées uniquement** conserve ces signaux.
- **Similaire à** permet de chercher un titre ou un identifiant parmi les 100 premiers résultats. Tu peux aussi cliquer sur **Scènes similaires**. Pour chaque catégorie active renseignée sur la scène de départ, le plugin divise le poids des éléments communs par le poids des éléments distincts des deux scènes réunies. Le pourcentage affiché est la moyenne pondérée. Si la scène candidate ne renseigne pas cette catégorie, elle y obtient zéro. La scène de départ et les scènes sans correspondance sont écartées. Les favoris et les lectures ne majorent pas la similarité. Les exclusions et le filtre de lecture restent actifs.
- **Au hasard** donne à chaque scène un poids égal à 1 plus son score et évite les répétitions immédiates quand le choix le permet.

## Cache local

Après vérification de l’accès à Stash, Discovery actualise la copie IndexedDB avant l’affichage. **Actualiser** relance ce contrôle. À chaque ouverture, le plugin lit un index de toutes les scènes (identifiants, dates de modification et compteurs), ainsi que les noms des tags, acteurs et studios. Il demande uniquement les fiches nouvelles ou modifiées par lots de 500. Il retire les identifiants disparus et actualise les compteurs même si la date de modification ne change pas. Si les données changent, il réécrit la copie locale en une seule transaction. Si le stockage échoue, les résultats restent disponibles pour la session.

**Reconstruire le cache** force un téléchargement complet. Utilise cette option après une restauration de base ou des changements de liens ou de noms de fichiers sans mise à jour des dates de modification des scènes. Si la bibliothèque change pendant la synchronisation, actualise à nouveau. En cas d’échec, relance la synchronisation.

**Vider le cache** efface la copie et conserve les préférences. Le navigateur stocke les titres ou noms de fichiers de remplacement, identifiants, dates de modification, associations, noms et compteurs de lecture. Le plugin ne conserve ni vidéos ni miniatures. Les profils Discovery du même navigateur sur ce site et ce chemin partagent ces données. Vide le cache avant de changer d’utilisateur ou de désinstaller le plugin. Supprime séparément l’entrée stash-discovery.v1 du stockage local pour réinitialiser les profils. La synchronisation du catalogue se fait en lecture seule. Bilan utilise les opérations de plugin Stash pour consulter les statistiques et enregistrer les sessions sur demande.

## Bilan

Le classement historique utilise les cumuls de Stash avant les préférences du profil. Chaque pourcentage représente la part du score dans le top 10 de sa catégorie. Pour les studios, ce pourcentage sert à l’affichage. Les sessions passées ne peuvent pas être reconstituées précisément.

Active le suivi séparément dans chaque navigateur depuis Bilan ou Réglages. Désactivé par défaut, il mesure les prochaines lectures de scènes dans le lecteur web Stash. Les pauses et les envois périodiques sauvegardent la progression. La fermeture de la page peut faire perdre les dernières secondes. Désactiver le suivi arrête les nouveaux enregistrements du navigateur et conserve les données existantes.

Avec le chemin par défaut, la première écriture crée `config/discovery-sessions.sqlite3` en dehors du dossier du plugin. Le journal contient un identifiant aléatoire de session, celui de la scène, le début estimé, la date de mise à jour, les secondes lues et la durée de la vidéo. Toute personne ayant accès à Discovery sur cette instance peut consulter le bilan commun aux navigateurs et profils. La prochaine écriture supprime les sessions de plus de 400 jours. Vider le cache ou désinstaller le plugin conserve le journal sur le serveur.

Choisis 7, 30, 90, 365 ou 400 jours pour classer par temps de lecture. Une session commencée dans la période doit atteindre 5 minutes ou 80 % pour une vidéo de moins de 5 minutes. Toutes les sessions de la période sur ces scènes contribuent au temps. Les acteurs se partagent ce temps à parts égales.

Le passage à la v0.4 recharge les fiches une fois. L’accueil et Discovery synchronisent les durées cumulées et les dates de lecture. Les requêtes lisent l’historique des lectures et le cache conserve les trois dates les plus récentes par scène, la durée du premier fichier et le temps lu. Ces données restent partagées même si le profil désactive leur influence.

## Tests locaux

Sur trois vidéos synthétiques, vérification du lecteur, des filtres du widget, de la recherche, du français, du maintien des rubriques natives et de la largeur mobile de 390 px. Test séparé de la page Discovery dans Edge avec Stash 0.32.1 et 100 000 fiches SQLite sans fichiers, via GraphQL réel. Premier chargement en 20,01 s. Deux réouvertures avec premières cartes en 1,09 et 0,90 s, synchronisations en 7,60 et 6,87 s. Après ajout, suppression, changement de titre, renommage de tag et lecture, deux fiches détaillées rechargées. Le test de lecture tournait également sur la machine. Ces mesures ne prédisent pas le délai sur un autre serveur.

Tests de classement avec Node 20 ou ultérieur depuis le dossier du plugin — `node --test tests/ranking.cjs tests/activity.cjs tests/weighted.cjs tests/mixed.cjs tests/rotation.cjs tests/wrapped.cjs tests/os.cjs tests/scene-api.cjs tests/native.cjs tests/indirect.cjs tests/combinations.cjs tests/strict.cjs`.
