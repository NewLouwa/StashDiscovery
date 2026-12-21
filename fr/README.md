# Stash Discovery

[English](../README.md) · [Version 0.9.9](https://github.com/NewLouwa/StashDiscovery/releases/tag/v0.9.9) · [Guide avancé et API](REFERENCE.md)

**Trouve une scène que tu n’as encore jamais lancée.** Discovery propose quatre carrousels sur l’accueil de Stash. Le premier combine tes tags et acteurs préférés. Les trois suivants explorent un genre, un acteur ou un studio. Chaque scène apparaît une seule fois parmi les quatre rangées.

![Bilan Discovery avec le temps de lecture et les classements des tags, acteurs et studios](../docs/recap-fr.png)

*Le bilan de sept scènes fictives dans un Stash Docker isolé. Les classements résument l’historique commun avant les filtres du profil.*

## Installation et mise à jour

1. Dans **Paramètres → Plugins → Plugins disponibles**, ajoute une seule fois la source **NewLouwa**. Si la source existe déjà, conserve son chemin local.

   <https://newlouwa.github.io/Stash-Plugins/index.yml>

2. Sélectionne **Stash Discovery** et installe-le. Pour les mises à jour, recherche les nouvelles versions depuis la même source et sélectionne Discovery.
3. Actualise le navigateur, ouvre **Discovery** dans la grille des catégories et sélectionne **Français** dans **Language**.

**Installation manuelle de secours** — Extrais [discovery-0.9.9.zip](https://github.com/NewLouwa/StashDiscovery/releases/download/v0.9.9/discovery-0.9.9.zip) directement dans `config/plugins/discovery/`, recharge les plugins puis le navigateur. Pour passer d’une installation manuelle au gestionnaire, sauvegarde et déplace d’abord le dossier manuel hors du répertoire des plugins. Laisse le journal en place. Conserve le même identifiant et évite les doublons.

L’enregistrement des sessions nécessite `python3` avec le module standard sqlite3 sur le serveur Stash. Les deux sont inclus dans l’image Docker officielle Stash v0.32.1 testée. L’enregistrement est désactivé par défaut.

## Essaie avec un tag

1. Dans **Réglages → Préférences et exclusions**, choisis **Tags**. Cherche un tag présent sur plusieurs scènes, par exemple « Ocean », puis sélectionne **Favoriser**.
2. Ouvre **Recommandations** et déplie **Pourquoi cette scène ?** sous une carte correspondante. Vérifie quels tags et favoris ont compté.
3. Clique sur **Scènes similaires** sous cette carte pour explorer les correspondances. Reviens dans les réglages et choisis **Neutre** pour annuler ta préférence.

![Page Recommandations avec Pourquoi cette scène déplié sous la première carte et les miniatures masquées](../docs/recommendations-fr.png)

*Exemple sur douze scènes fictives dans un Stash Docker isolé. Le détail montre pourquoi le tag Ocean contribue à la recommandation.*

Pour masquer ces explications, décoche **Afficher « Pourquoi cette scène ? »** dans **Réglages → Profil actif**. Cette option est activée par défaut. Tu peux la modifier pour chaque profil sans changer le classement ni retirer le bouton **Scènes similaires**.

## Les quatre carrousels de l’accueil

![Les quatre carrousels de Discovery avec les miniatures masquées, du mode mixte aux sélections Ocean, Alex Lane et Atlas](../docs/home-fr.png)

*Sur 72 scènes fictives dans un Stash Docker isolé, le premier carrousel combine tags et acteurs. Les trois suivants montrent le tag Ocean, l’acteur Alex Lane et le studio Atlas. Les bandes diagonales masquent les miniatures pour cette démonstration.*

Utilise les flèches latérales pour faire défiler les cartes. Choisis un autre nom au-dessus d’une rangée pour changer sa sélection.

## Scènes similaires sous le lecteur

Dans **Réglages**, coche **Afficher les scènes similaires sur les fiches vidéo** pour le profil actif, puis ouvre une scène et descends sous le lecteur.

![Grille de douze scènes similaires sur une fiche vidéo Stash, avec les miniatures masquées et le bouton Afficher plus](../docs/similar-fr.png)

*Douze suggestions parmi 32 scènes fictives dans un Stash Docker isolé. La scène ouverte est exclue. Les bandes diagonales masquent les miniatures pour la démonstration. Clique sur **Afficher plus** pour charger la suite.*

## Ce qui change tes résultats

![Réglages de Discovery avec le profil actif, les poids des signaux et les préférences indirectes](../docs/settings-fr.png)

*Dans ce profil de démonstration, les scènes similaires sont activées et le filtre **Jamais commencées uniquement** reste coché.*

| Objectif | Réglage |
| --- | --- |
| Revoir des scènes commencées | Décoche **Jamais commencées uniquement** sur le profil actif. |
| Comprendre les scores | Ouvre **Mes goûts**. Les classements affichent dix entrées, mais toutes les entrées admissibles participent au calcul. |
| Ajuster les signaux | Les valeurs initiales sont de 8/10 pour les notes des scènes, 5/10 pour les vues et 0/10 pour les O. Zéro désactive le signal. |
| Afficher des suggestions sous le lecteur | Active **Afficher les scènes similaires sur les fiches vidéo** dans **Réglages**. |

**Une scène commencée peut disparaître avant de compter comme vue.** Par défaut, même sur un ancien profil, une position de reprise, une durée ou un compteur positif, une date de lecture ou un historique suffisent à l’écarter. Discovery ne complète jamais une rangée avec des scènes commencées en mode strict.

Avec le suivi d’activité de Stash activé, Discovery modifie le seuil de vue automatique du lecteur web natif. Il faut cinq minutes de lecture ou 80 % pour les vidéos plus courtes. Pour une vidéo de deux minutes, il faut donc 96 secondes. Les lecteurs externes peuvent compter autrement.

## Mes goûts

![Mes goûts avec les notes, les préférences indirectes et les scores de visionnage par tag, acteur et studio](../docs/tastes-fr.png)

*La même bibliothèque fictive contient 24 scènes notées. Dans les trois colonnes du bas, Forest, Sam River et Atlas arrivent en tête pour les lectures. Déplie les favoris et les notes en haut de la page pour voir leurs contributions séparées.*

## Wrapped

Ouvre **Bilan → Lancer mon bilan**. Les flèches changent de page, Espace met en pause et Échap ferme le bilan. La musique est facultative.

![Animation des classements et de l’évolution des goûts sur des scènes fictives](../docs/wrapped-fr.gif)

*Démonstration accélérée sur 24 scènes fictives dans un Stash Docker isolé.*

Les préférences sont locales au navigateur. L’historique Stash est partagé. Le journal facultatif s’active par navigateur et regroupe les sessions sur le serveur. Les utilisateurs de Discovery peuvent consulter les bilans communs. Désactiver le journal conserve les données déjà enregistrées.

## Dépannage

- **Rangée vide** — Vérifie les exclusions et la disponibilité des données de lecture. Si le mode strict ne peut pas confirmer qu’une scène est inédite, il la masque.
- **Note ou lecture absente** — Clique sur **Actualiser**. Après une restauration de base, reconstruis le cache dans **Réglages**.
- **Bilan incomplet** — Stash fournit des cumuls et des dates. Le journal ne reconstitue pas les sessions antérieures à son activation.

Le ZIP 0.9.9 a été testé dans un conteneur Docker Stash 0.32.1 isolé. Consulte le [guide avancé](REFERENCE.md) pour les pondérations, le stockage et l’API des thèmes. Aucun fichier de licence ne figure dans le dépôt à la version 0.9.9.
