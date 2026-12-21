# Discovery · Guide avancé

[Retour au guide](README.md) · [English](../REFERENCE.md)

## Modes de classement

- **Mixte** est le choix par défaut, y compris pour les anciens profils sans mode enregistré. Il combine tous les tags et acteurs admissibles selon les poids du profil.
- **Tags pondérés** utilise tous les tags admissibles. Les tags favoris ajoutent toujours des points.
- **Classique** utilise toutes les catégories actives, studios compris, comme en v0.4.3. La similarité reste calculée séparément sur les métadonnées.

## Scènes similaires sur les fiches vidéo

Dans **Découverte → Réglages → Profil actif**, coche **Afficher les scènes similaires sur les fiches vidéo**. Ce réglage est désactivé par défaut et conservé dans ce navigateur pour chaque profil. Sous le lecteur et les détails, les cartes natives apparaissent par groupes de douze. **Afficher plus** ajoute le groupe suivant. La grille utilise le classement de **Scènes similaires**, les exclusions et le filtre de lecture du profil. La vidéo ouverte ne figure jamais dans les résultats. La synchronisation démarre à proximité de la grille.

## Favoris et notes Stash

Dans **Réglages → Pondération du profil**, règle les favoris Stash (10/10), les notes des acteurs (8/10) et des studios (7/10). Zéro désactive le signal. Tes autres réglages sont conservés. **Mes goûts** détaille les points individuels avant pondération de la catégorie. **Pourquoi cette scène ?** indique les critères correspondants.

À chaque synchronisation, Discovery lit les cœurs des tags, acteurs et studios et les notes des acteurs et studios sans les écrire dans le cache persistant. Clique sur **Actualiser** après une modification dans Stash. Un cœur par catégorie peut contribuer au score d’une scène. Quand une préférence locale compte déjà, elle remplace le bonus du même cœur. Les exclusions restent prioritaires. Les notes des acteurs admissibles et notés sont moyennées après conversion selon le même barème que les scènes. Le mode mixte inclut les cœurs et les notes explicites du studio. Le mode tags reste limité aux tags. La similarité pondère les critères partagés et distincts. Ces règles s’appliquent aussi aux listes fournies aux thèmes.

## Notes et O

Dans **Réglages → Pondération du profil**, règle séparément les notes des scènes (8/10 par défaut) et les O (0/10 par défaut). Le niveau 0 désactive le signal. Les deux utilisent les données communes de Stash, indépendamment de l’apprentissage par lectures. **Mes goûts** indique combien de scènes notées ont des métadonnées.

Les notes supérieures à 50/100 favorisent la scène et ses critères. Les notes inférieures les pénalisent. Une note de 50 ou une note absente est neutre. Les notes de 3, 4 et 5 étoiles apportent 70 %, 85 % et 100 % du signal positif. Les valeurs intermédiaires suivent une interpolation linéaire. Après partage, le bonus des O utilise log(1 + cumul) rapporté au maximum logarithmique de la catégorie. Le Wrapped conserve les nombres réels. Chaque O ajoute du poids aux tags et au studio. Les acteurs retenus se partagent la contribution. Les exclusions restent prioritaires. Le poids de chaque signal est plafonné par catégorie. Les éléments communs aux scènes similaires sont évalués avec une intersection et une union pondérées. Une note basse de la candidate réduit aussi le résultat. Sans critère commun, aucune similarité. La note directe fonctionne même sans métadonnées.

**Bilan → Activité O** donne les records, les trois classements, les habitudes par heure et jour, le calendrier et les favoris mensuels. Choisis une année pour lancer un bilan O annuel. Le calendrier et les favoris mensuels présentent la dernière année avec des dates si aucune année n’est sélectionnée. L’historique complet inclut les O dans le Wrapped sauf si tu décoches la case. Les périodes du journal ne les incluent pas. Chaque écran dure dix secondes, sauf la dernière carte qui reste affichée. La note de musique active une bande-son locale facultative.

Discovery lit les compteurs et dates O des scènes directement dans Stash. Aucune dépendance à Insights. Aucun O ne crée de vue. Les compteurs sans date figurent dans les totaux et classements globaux uniquement. Heure locale, semaines du lundi au dimanche, série active si le dernier jour est aujourd’hui ou hier. Les notes et les données O restent en mémoire, hors du cache IndexedDB de Discovery.

## Préférences indirectes

Dans **Réglages → Préférences indirectes**, règle les quatre plafonds par profil. Les acteurs influencent les tags à 25 % et les studios à 15 %. Les studios influencent les acteurs à 20 % et les tags à 20 %. Mets les quatre valeurs à zéro pour retrouver le calcul précédent. **Mes goûts** indique les points ajoutés. Ces préférences alimentent les carrousels, les recommandations, la similarité pondérée et les thèmes compatibles.

Seul le plus fort signal positif explicite de chaque acteur ou studio sert de départ (préférence locale, cœur Stash pondéré ou note individuelle pondérée). Aucune propagation en cascade. Le calcul multiplie ce signal par le taux et par la fréquence de l’association parmi les scènes admissibles de la source, avec trois scènes ajoutées au dénominateur pour atténuer les petits échantillons. Les acteurs admissibles se partagent le crédit d’une scène du studio. Le bonus des tags est multiplié par la proportion de scènes admissibles qui ne portent pas ce tag. Les contributions cumulées sont plafonnées par lien et par cible. Seul le meilleur bonus par catégorie s’ajoute à une recommandation. Les exclusions restent prioritaires.

## Liens adaptatifs et combinaisons de tags

Dans **Réglages → Préférences indirectes**, les liens entre acteurs et studios utilisent une fréquence ajustée. Le calcul passe progressivement de la fréquence linéaire à sa racine carrée selon le nombre de scènes de la source. Une seule scène garde la fréquence initiale. Les plafonds et la réduction des petits échantillons restent actifs. Les liens vers les tags conservent le calcul précédent.

Les vues qualifiées, les notes des scènes et les O activés dans le profil servent à apprendre des paires et des trios. Il faut deux scènes positives distinctes pour une paire et trois pour un trio. Une note basse réduit les points. Les tags répandus ont moins de poids. Sur les scènes très renseignées, l’apprentissage des combinaisons retient au maximum vingt tags récurrents parmi les plus rares. Le classement individuel des tags utilise toujours tous les tags admissibles.

Seule la meilleure combinaison complète apporte un bonus à une vidéo, plafonné à 0,3 point avant pondération de la catégorie par défaut. La similarité exige que la combinaison soit commune aux deux scènes. **Mes goûts** affiche les dix premières combinaisons et **Pourquoi cette scène ?** indique la correspondance. Pour retrouver le classement de la v0.9.6, désactive les liens adaptatifs et règle les combinaisons sur zéro.

## Cache local

Après vérification de l’accès à Stash, Discovery actualise la copie IndexedDB avant l’affichage. **Actualiser** relance ce contrôle. À chaque ouverture, le plugin lit un index de toutes les scènes (identifiants, dates de modification et compteurs), ainsi que les noms des tags, acteurs et studios. Il demande uniquement les fiches nouvelles ou modifiées par lots de 500. Il retire les identifiants disparus et actualise les compteurs même si la date de modification ne change pas. Si les données changent, il réécrit la copie locale en une seule transaction. Si le stockage échoue, les résultats restent disponibles pour la session.

**Reconstruire le cache** force un téléchargement complet. Utilise cette option après une restauration de base ou des changements de liens ou de noms de fichiers sans mise à jour des dates de modification des scènes. Si la bibliothèque change pendant la synchronisation, actualise à nouveau. En cas d’échec, relance la synchronisation.

**Vider le cache** efface la copie et conserve les préférences. Le navigateur stocke les titres ou noms de fichiers de remplacement, identifiants, dates de modification, associations, noms et compteurs de lecture. Le plugin ne conserve ni vidéos ni miniatures. Les profils Discovery du même navigateur sur ce site et ce chemin partagent ces données. Vide le cache avant de changer d’utilisateur ou de désinstaller le plugin. Supprime séparément l’entrée stash-discovery.v1 du stockage local pour réinitialiser les profils. La synchronisation du catalogue se fait en lecture seule. Bilan utilise les opérations de plugin Stash pour consulter les statistiques et enregistrer les sessions sur demande.

## Bilan

Le classement historique utilise les cumuls de Stash avant les préférences du profil. Chaque pourcentage représente la part du score dans le top 10 de sa catégorie. Pour les studios, ce pourcentage sert à l’affichage. Les sessions passées ne peuvent pas être reconstituées précisément.

Active le suivi séparément dans chaque navigateur depuis Bilan ou Réglages. Désactivé par défaut, il mesure les prochaines lectures de scènes dans le lecteur web Stash. Les pauses et les envois périodiques sauvegardent la progression. La fermeture de la page peut faire perdre les dernières secondes. Désactiver le suivi arrête les nouveaux enregistrements du navigateur et conserve les données existantes.

Avec le chemin par défaut, la première écriture crée `config/discovery-sessions.sqlite3` en dehors du dossier du plugin. Le journal contient un identifiant aléatoire de session, celui de la scène, le début estimé, la date de mise à jour, les secondes lues et la durée de la vidéo. Toute personne ayant accès à Discovery sur cette instance peut consulter le bilan commun aux navigateurs et profils. La prochaine écriture supprime les sessions de plus de 400 jours. Vider le cache ou désinstaller le plugin conserve le journal sur le serveur.

Choisis 7, 30, 90, 365 ou 400 jours pour classer par temps de lecture. Une session commencée dans la période doit atteindre 5 minutes ou 80 % pour une vidéo de moins de 5 minutes. Toutes les sessions de la période sur ces scènes contribuent au temps. Les acteurs se partagent ce temps à parts égales.

L’accueil et Discovery synchronisent les durées cumulées et les dates de lecture. Les requêtes lisent l’historique des lectures et le cache conserve les trois dates les plus récentes par scène, la durée du premier fichier et le temps lu. Ces données restent partagées même si le profil désactive leur influence.

## Interface pour les thèmes

Dans le navigateur, vérifie `window.StashDiscovery?.version === 1`. Écoute `stash-discovery:ready` si le thème démarre en premier et `stash-discovery:profile` pour recalculer après un changement de profil. La grille native reste facultative et indépendante.

`await window.StashDiscovery.getSceneRecommendations(sceneId, {limit: 12, signal})` renvoie `{sceneId, similar, forYou}`. Les deux tableaux contiennent uniquement des objets `{id, score}` dans l’ordre de présentation. Les identifiants sont des chaînes. La limite vaut de 1 à 48 par section. Le signal AbortSignal est facultatif. Une scène inaccessible ou une synchronisation impossible entraîne un rejet. Les scores de similarité et du mode mixte ont des échelles différentes. Les listes excluent la scène ouverte et ne se recoupent pas. Les résultats personnalisés sans score positif sont omis.

Pour remplacer la grille sur une seule fiche, appelle `const release = window.StashDiscovery.claimScenePage(sceneId)` au montage. Annule la requête et appelle `release()` au démontage ou en cas d’échec. Un second thème ne peut pas réserver la même fiche.

## Tests locaux

Tests de classement avec Node 20 ou ultérieur depuis le dossier du plugin — `node --test tests/ranking.cjs tests/activity.cjs tests/weighted.cjs tests/mixed.cjs tests/rotation.cjs tests/wrapped.cjs tests/os.cjs tests/scene-api.cjs tests/native.cjs tests/indirect.cjs tests/combinations.cjs tests/strict.cjs`.
