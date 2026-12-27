# Démarrage local de la refonte StoryForge

La refonte tourne dans `jdr_app-refonte-campagne` avec des ports distincts de l’instance historique : frontend `5198`, API `8001`. L’instance historique reste sur ses ports habituels `5173`/`8000` et ce script ne l’arrête pas.

## Prérequis locaux

- PHP 8.3 et les extensions Composer requises.
- Composer et Node/npm disponibles.
- Dépendances frontend présentes (`front/node_modules`) et dépendances Symfony installées depuis `back/composer.lock`.
- MySQL local démarré, avec la base existante `jdr_app` sur `127.0.0.1:3306`.
- Fichiers locaux ignorés par Git : `back/.env`, `back/.env.local`, `back/config/jwt/private.pem`, `back/config/jwt/public.pem` et `front/.env.local`.

Ne copiez jamais ces fichiers dans Git et ne partagez pas leur contenu. La configuration de la refonte utilise la base locale `jdr_app`, l’API `http://127.0.0.1:8001/api` et l’origine frontend `http://127.0.0.1:5198`.

## Démarrage

Depuis PowerShell à la racine du worktree :

```powershell
.\start-dev.ps1
```

Le script vérifie les prérequis, confirme par une requête SQL en lecture seule que la connexion pointe sur `jdr_app`, démarre seulement les serveurs manquants et contrôle la page Vite, l’accès non authentifié à `/api/me` (401) et la route de connexion avec un corps vide (400/401). Le serveur PHP de développement utilise `back/public/dev-router.php` : les fichiers existants sous `public/` sont servis comme fichiers statiques, et les autres requêtes sont transmises à Symfony. Cela conserve les bons types MIME pour les images et autres médias. Il ne crée pas de compte, n’envoie pas d’identifiants, ne lance aucune migration et ne modifie pas le schéma.

- Connexion manuelle : `http://127.0.0.1:5198/login`
- Backend de refonte : `http://127.0.0.1:8001/api`
- API non authentifiée : `/api/me` doit rester refusée.

L’utilisateur effectue lui-même la connexion dans le navigateur. Les campagnes, personnages, cartes et permissions ne sont vérifiés avec le compte réel qu’après cette connexion. Les sorties des serveurs sont dans `%TEMP%\storyforge-refonte-*.log`.

## Schéma partagé

La base contient deux campagnes, aucune archivée. `doctrine:schema:validate` signale néanmoins un écart de mapping et `doctrine:schema:update --dump-sql` propose notamment de retirer `campaign.deleted` et des index existants. N’exécutez pas `schema:update --force` et ne lancez aucune migration pour ce worktree sans accord explicite. Ce constat est documenté pour éviter toute opération qui modifierait la base partagée.

## Vérifications automatisées

Depuis `front/` :

```powershell
node --test tests/*.test.js
node_modules/.bin/vitest run --config vitest.campaign.config.js --configLoader runner
node_modules/.bin/vitest run --config vitest.dice.config.js --configLoader runner
npm run lint
node_modules/.bin/vite build --configLoader runner --outDir <dossier-de-build-isole>
```

Ces contrôles ne remplacent pas la connexion manuelle et la vérification des campagnes dans le navigateur.
## Écart connu entre le schéma et le backend de refonte

La base locale `jdr_app` possède le champ `campaign.deleted` et les index uniques des migrations `Version20261030000000` et `Version20261030000001`. L’environnement historique contient des modifications locales de `Campaign` et `CampaignRepository` qui correspondent à cette fonctionnalité. Le backend suivi par le worktree `refonte/campagne` ne contient pas ces changements; `CampaignMemberRepository` référence toutefois `c.deleted`, qui n’est pas mappé par son entité.

`doctrine:migrations:status` indique trois versions exécutées, dont deux non disponibles dans les fichiers de migration de ce worktree. `doctrine:schema:validate` n’est pas synchronisé. Le SQL affiché par `doctrine:schema:update --dump-sql` proposerait notamment de supprimer `campaign.deleted` et deux index uniques, ainsi que d’autres changements de types/nullabilité. Ce SQL n’a pas été exécuté. Aucune migration, synchronisation ou modification de schéma n’est autorisée dans cette configuration.

La base contient actuellement deux campagnes, aucune archivée. La connexion et l’affichage de ces données en lecture peuvent être vérifiés. Les actions de membership/permissions qui utilisent `CampaignMemberRepository` et toute mutation de campagne sont à éviter jusqu’à ce qu’une correction backend compatible soit préparée et validée séparément.
