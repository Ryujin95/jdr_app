# Instructions pour Codex — jdr_app

## Vue d'ensemble

- Le dépôt contient un frontend React/Vite dans `front/` et un backend Symfony/PHP dans `back/`.
- Respecter la séparation frontend/backend et les conventions déjà présentes dans chaque dossier.

## Méthode de travail

- Lire les fichiers concernés avant de les modifier.
- Pour une tâche qui touche plusieurs fichiers, proposer un plan bref avant d'implémenter.
- Garder les modifications limitées au besoin exprimé ; ne pas effectuer de refactorings non nécessaires.
- Ne pas ajouter, mettre à jour ou supprimer une dépendance sans le signaler et demander confirmation.
- Ne pas créer de commit, pousser une branche ou ouvrir une pull request sans demande explicite.
- Préserver les modifications existantes de l'utilisateur et ne jamais les annuler sans son accord.

## Qualité et vérification

- Ajouter ou adapter des tests lorsque le comportement est modifié et qu'une infrastructure de test existe.
- Après une modification frontend, exécuter les vérifications pertinentes depuis `front/` (au minimum `npm run lint` ou `npm run build` lorsque possible).
- Après une modification backend, exécuter les vérifications Symfony/PHP pertinentes depuis `back/` et indiquer celles réellement lancées.
- Ne pas affirmer qu'une vérification a réussi sans l'avoir exécutée.
- À la fin de chaque tâche, résumer les fichiers modifiés, le comportement obtenu et les commandes de vérification exécutées.

## Données et sécurité

- Ne pas inclure de secrets, clés API, jetons ou identifiants dans le code, les journaux ou les réponses.
- Demander confirmation avant toute opération destructive ou touchant à des données persistantes (migration, suppression, réinitialisation de base de données).

## Fonctionnalités terminées et validées

- Lorsqu’un utilisateur déclare une fonctionnalité, un composant, une page, une mécanique ou une partie du projet terminé et validé, considérer cette partie comme stable.
- Préserver exactement ce qui a été validé : ne pas le modifier, le refactoriser, le déplacer, le renommer, en changer le comportement ou l’apparence, ni modifier ses fichiers sans nécessité réelle.
- Ne retoucher une partie validée que si l’utilisateur le demande explicitement, si une modification nouvelle y provoque une véritable régression, ou si une correction importante de sécurité ou de stabilité l’exige réellement.
- Pour toute correction nécessaire, limiter le changement à la plus petite portée possible et préserver les autres aspects déjà validés.
- Lors du développement d’une nouvelle fonctionnalité, donner priorité à son ajout sans modifier les fonctionnalités stables pour nettoyer, harmoniser ou refactoriser le code.

## À préciser au fil du projet

- Commandes exactes de lancement du frontend et du backend.
- Commandes de test, qualité et formatage de référence.
- Conventions d'API, d'authentification, de traduction et de base de données.

## Disponibilité et stabilité de l'environnement local

L'environnement local de StoryForge doit rester pleinement fonctionnel pendant toute la durée du développement.

Avant chaque livraison :

- Vérifier le démarrage du frontend et du backend.
- Vérifier la configuration des variables d'environnement.
- Vérifier la connexion à la base de données prévue pour les essais locaux.
- Vérifier le fonctionnement réel de l'authentification.
- Vérifier l'accès aux campagnes et aux fonctionnalités existantes.
- Exécuter les tests automatisés nécessaires.
- Vérifier l'application dans un navigateur.
- Fournir une URL locale fonctionnelle à l'utilisateur.
- Laisser les serveurs nécessaires disponibles pour permettre la validation manuelle.

Les tests automatisés, les mocks HTTP et la réussite du build ne suffisent pas à considérer une livraison comme terminée.

Une livraison est considérée comme incomplète si l'utilisateur ne peut pas se connecter et utiliser l'application.

Si une vérification réelle nécessite une intervention de l'utilisateur, l'indiquer explicitement. Ne jamais annoncer une vérification comme réussie si elle n'a pas été effectuée.

Ne jamais enregistrer de mot de passe, de token JWT ou de secret dans `AGENTS.md`, les fichiers de test, les logs ou Git.

Ne jamais modifier les données de l'utilisateur pour contourner un problème technique.

Ces règles s'appliquent à toutes les futures interventions de Sol et Luna, quelle que soit la branche de développement.
## Protection de la version stable

Toute intervention doit préserver la version stable de StoryForge, les branches protégées, les changements locaux préexistants et les fonctionnalités déjà validées.

## Configuration des worktrees

Lors de la création d'un nouveau worktree, vérifier immédiatement les dépendances, les fichiers d'environnement, les clés JWT, la configuration API, la base de données et les ports nécessaires.

Ne jamais commencer une nouvelle phase de développement avec un environnement local incomplet.

## Protection de la base de données

La base locale peut être partagée entre les branches compatibles.

Toute modification de son schéma, migration, réinitialisation ou suppression nécessite l'autorisation préalable de l'utilisateur.

Les tests automatisés susceptibles de modifier des données doivent utiliser une base de test distincte ou des fixtures isolées.

## Validation obligatoire

Les tests automatisés, les mocks HTTP, le lint et la réussite du build ne suffisent pas à considérer une livraison comme terminée.

Une vérification réelle dans le navigateur doit également être effectuée.

Si une vérification nécessite les identifiants de l'utilisateur, lui demander d'effectuer personnellement la connexion.

Ne jamais annoncer une vérification comme réussie si elle n'a pas été réalisée.

## Procédure de démarrage

Documenter les commandes exactes, les ports, les URL, les prérequis et l'utilisation du script de démarrage.

Cette documentation doit être maintenue à jour lorsque la configuration évolue.

## Application permanente

Ces règles s'appliquent à toutes les futures interventions de Sol et Luna, sur toutes les branches de StoryForge.

Chaque agent doit consulter et respecter `AGENTS.md` avant de commencer son travail.