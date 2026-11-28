# Revue de code et point d'avancement — 28/09/2026

Revue du code de `main` (commit `6ab0f1a`) confrontée aux documents de cadrage du projet :
[`scope-and-stack.fr.md`](../scope-and-stack.fr.md), [`equipe-et-planning.md`](../equipe-et-planning.md),
[`planning-gantt.md`](../planning-gantt.md), [`Backlog du produit.pdf`](../Backlog%20du%20produit.pdf)
et [`CLAUDE.md`](../../CLAUDE.md).

> **Suites données (28/09/2026)** : les constats des §5 et §6 qui pouvaient être corrigés
> directement l'ont été le jour même (liste récapitulative dans [`../todo.md`](../todo.md) §5).
> Ce qui demande une décision d'équipe, un accès au serveur ou un vrai développement est planifié
> dans [`../todo.md`](../todo.md). Ce rapport reste l'état **constaté** au 28/09 et n'est pas modifié
> au fil des corrections.

## 1. Verdict en une page

| Axe                             | État                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| Couverture du backlog produit   | **100 %** des 7 epics, y compris les US optionnelles (en italique dans le backlog)                |
| Qualité du code                 | **Bonne** — architecture en couches respectée, code commenté en français, conventions OK          |
| Tests automatisés               | 158 tests, 12 suites, **tous verts** — mais les accès base de données ne sont pas couverts        |
| Chaîne qualité (lint, CI)       | En place et fonctionnelle                                                                         |
| Avance sur le planning          | **≈ 8 semaines d'avance** sur le Gantt (phases 1 à 4 de développement déjà livrées)               |
| Prêt pour la mise en production | **Non** — rien n'est fait côté déploiement, et la configuration de session n'est pas prod-ready   |
| Livrables hors code             | **0 sur 5 commencés** (dossier de conception, cahier de tests, PowerPoint, vidéo, appli en HTTPS) |
| Répartition dans l'équipe       | **Point faible n°1** — 2 personnes sur 5 ont contribué, 3 rôles ne sont pas encore pourvus        |

En résumé : le produit est en avance et de bonne facture, **le risque a basculé du code vers les
livrables et la participation de l'équipe**. Le temps gagné doit être réinvesti tout de suite dans
le déploiement, le dossier de conception, le cahier de tests, et l'intégration des 3 membres qui
n'ont pas encore de tâche.

## 2. Ce qui a été vérifié (et comment)

Commandes lancées sur `main` au 28/09/2026 :

| Vérification           | Commande                 | Résultat                                                        |
| ---------------------- | ------------------------ | --------------------------------------------------------------- |
| Compilation TypeScript | `npx tsc --noEmit`       | ✅ 0 erreur (après `npx prisma generate`, voir §6.13)           |
| Lint                   | `npx eslint .`           | ✅ 0 erreur, 0 avertissement                                    |
| Format                 | `npx prettier --check .` | ✅ (avec `--end-of-line auto`, voir §6.12)                      |
| Tests                  | `npx jest`               | ✅ 158 tests / 12 suites, ~25 s                                 |
| Couverture             | `npx jest --coverage`    | Contrôleurs/services métier > 90 %, repositories Prisma 15–31 % |

Relecture manuelle : les 45 fichiers de `src/`, les 21 vues EJS, les 4 scripts de `public/js/`,
le schéma Prisma, le seed, la CI et le README.

## 3. Couverture fonctionnelle : backlog produit → code

Toutes les US/TS du backlog sont implémentées, **y compris les optionnelles**.

| Epic                           | User stories                               | État | Où                                                                  |
| ------------------------------ | ------------------------------------------ | ---- | ------------------------------------------------------------------- |
| 1 — Annonces de trésorerie     | US1 à US7 (dont US7 graphique)             | ✅   | `treasuryController.ts`, `views/tresorerie.ejs`                     |
| 2 — Recherche de remise        | US1 à US7 (lignes/page, détail, n° remise) | ✅   | `remiseController.ts`, `views/remises.ejs`                          |
| 3 — Recherche des impayés      | US1 à US3 + _US4 (tranches de 100 €)_      | ✅   | `unpaidController.ts`, `unpaidService.ts:37`, `views/impayes.ejs`   |
| 4 — Graphiques de statistiques | US1 à US5 (dont _US2 comparaison au CA_)   | ✅   | `statsController.ts`, `public/js/graphiques.js`                     |
| 5 — Édition des rapports       | US1 à US5 (XLS, CSV, PDF, titres, date)    | ✅   | `services/export/`                                                  |
| 6 — Authentification           | TS1, TS2, TS3, TS5 + _TS6 (« l'œil »)_     | ✅   | `authController.ts`, `views/connexion.ejs:31-34`                    |
| 7 — Droits et accès            | TS1 à TS4                                  | ✅   | `middlewares/requireRole.ts`, filtrage SIREN dans les 4 contrôleurs |

Détails vérifiés ligne à ligne :

- Titres de rapport en majuscules et « EXTRAIT DU jj/mm/aaaa » : `services/export/report.ts:35-43`,
  au format exact demandé par l'US4 de l'Epic 5 (`… DE L'ENTREPRISE DUPONT N° SIREN 456 278 556`).
- Bandeau « ATTENTION : C'est votre dernier essai… » après 2 échecs : `authService.ts:7,27`.
- Montants négatifs en rouge à l'écran **et** dans le XLS exporté (`xlsxExport.ts:42-45`) — pas demandé,
  mais cohérent, à signaler au Product Owner à la démo.
- Les 8 motifs d'impayés du backlog sont bien la table de référence (`lib/motifs.ts`, modèle `MotifImpaye`).

**Au-delà du backlog** (bonus déjà en place) : pages d'erreur 404/500, blocage de l'identifiant 5 min
au 3ᵉ échec, pagination, indicateurs sur les pages d'accueil, régénération de session à la connexion,
en-têtes de sécurité HTTP, responsive mobile.

## 4. Points forts du code

1. **L'architecture du document de cadrage est réellement respectée** : `routes/` → `controllers/` →
   `services/` → Prisma, aucun raccourci. Un seul point d'entrée JSON (`/statistiques/donnees`),
   comme prévu dans `scope-and-stack.fr.md` §6.
2. **Le contrôle d'accès est systématique et non contournable** : le SIREN du client est réimposé
   depuis la session dans les 4 contrôleurs métier (`remiseController.ts:32-35` et équivalents),
   donc modifier l'URL ne donne rien. C'est testé (`tests/access.test.ts`).
3. **Injection de dépendances propre** : `createApp({ users, treasury, … })` permet aux tests de
   tourner sans base de données ni navigateur (`app.ts:28-45`). C'est ce qui rend les 158 tests rapides.
4. **Requêtes SQL brutes correctement paramétrées** : les `$queryRaw` utilisent `Prisma.sql`/`Prisma.join`
   (`prismaTreasuryRepository.ts`, `prismaStatsRepository.ts`, `prismaUnpaidRepository.ts:85-116`) —
   pas d'injection SQL possible.
5. **Sécurité applicative soignée pour un projet d'école** : `bcrypt`, régénération de session,
   cookie `httpOnly` + `sameSite: lax`, `x-powered-by` désactivé, `X-Frame-Options`, pas de détail
   technique renvoyé sur erreur 500, mot de passe jamais réaffiché dans un formulaire en erreur
   (`adminController.ts:44-48`), libellés insérés en `textContent` et non en HTML (`statistiques.js:78-80`).
6. **Commentaires en français qui expliquent le _pourquoi_**, souvent avec la référence à l'US
   correspondante — exactement ce qu'attend le livrable « code source commenté ».
7. **Accessibilité prise au sérieux** : `role="alert"`, `aria-expanded`, `aria-controls`, `aria-label`
   sur les tableaux dépliables et les graphiques.

## 5. Constats bloquants avant la mise en production (Phase 4)

### 5.1 Configuration de session non adaptée à la production — `src/app.ts:76-83`

Trois problèmes dans le même bloc :

- **Store par défaut (MemoryStore)** : toutes les sessions sont perdues à chaque redémarrage PM2
  (tout le monde est déconnecté après un `pm2 restart` ou un déploiement), et `express-session`
  affiche un avertissement explicite « non conçu pour la production » car la mémoire n'est jamais libérée.
- **`cookie.secure` absent** : le cookie de session part aussi en clair si une requête arrive en HTTP.
  Derrière Nginx il faut aussi `app.set('trust proxy', 1)`, sinon `secure: true` casse tout.
- **`process.env.SESSION_SECRET ?? 'change-me'`** : si la variable manque sur le VPS, l'application
  démarre quand même avec un secret public et connu.

→ À faire : `connect-pg-simple` (la base Postgres est déjà là), `secure: process.env.NODE_ENV === 'production'`,
`trust proxy`, et un démarrage qui échoue si `SESSION_SECRET` est absent en production.

### 5.2 Les données de démonstration seront quasi vides le jour de la soutenance — `prisma/seed.ts:98`

La plage est figée en dur : `businessDays(new Date('2026-06-01'), new Date('2026-09-22'))`.
Or l'écran Statistiques et les indicateurs d'accueil affichent par défaut **les 4 mois glissants**.
Le 30/11/2026, cette fenêtre couvrira août → novembre : **deux mois sur quatre seront vides, et les
graphiques d'octobre/novembre seront plats**.

→ À faire : générer les données relativement à la date du jour (ex. `today - 5 mois` → `today`).
C'est un détail de 3 lignes qui change complètement l'effet de la démo.

### 5.3 Rien n'existe côté déploiement

Aucun fichier PM2 (`ecosystem.config.js`), aucune configuration Nginx, aucune procédure de
déploiement, aucun nom de domaine, pas de `prisma migrate deploy` documenté, pas de section
« Déploiement » dans le README. Or « application en HTTPS avec un nom de domaine » est le **livrable n°1**
du sujet, et le seul qui ne peut pas se rattraper en une soirée (DNS, certificat Let's Encrypt, pare-feu).

### 5.4 Comptes de démonstration — `prisma/seed.ts:15-19`

`admin/admin123`, `po/po123`, `client/client123` : parfaits en local, mais le seed ne doit jamais
tourner sur le VPS. À l'inverse, la création d'un compte client impose 8 caractères minimum
(`accountService.ts:14`) : la procédure de création des comptes « réels » de la démo reste à définir
(qui crée le compte PO et le compte admin en production, et comment).

## 6. Constats de qualité et de cohérence

### 6.1 Deux définitions concurrentes d'un « impayé »

- La recherche d'impayés considère qu'une transaction est impayée **si une ligne `Impaye` lui est
  rattachée** (`prismaUnpaidRepository.ts:12-22`).
- Les statistiques considèrent qu'une transaction est impayée **si son montant est négatif**
  (`prismaStatsRepository.ts:33-35`).

Rien en base n'impose que les deux coïncident : une transaction négative sans ligne `Impaye`
apparaîtrait dans les graphiques mais pas dans la liste des impayés (et inversement). Le seed
garantit la cohérence aujourd'hui, donc le bug est invisible — mais il existera dès qu'une donnée
sera saisie autrement. → Choisir **une** définition, l'appliquer partout, et l'écrire dans le
dossier de conception (c'est typiquement une règle de gestion à documenter).

### 6.2 Les accès base de données ne sont pas testés

| Fichier                       | Couverture |
| ----------------------------- | ---------- |
| `prismaUnpaidRepository.ts`   | 15 %       |
| `prismaUserRepository.ts`     | 17 %       |
| `prismaStatsRepository.ts`    | 19 %       |
| `prismaTreasuryRepository.ts` | 23 %       |
| `prismaRemiseRepository.ts`   | 31 %       |

C'est la conséquence logique du choix (excellent par ailleurs) de tester avec des dépôts en mémoire.
Mais cela veut dire qu'**aucun test ne vérifie une seule requête SQL réelle**, alors que les trois
requêtes les plus subtiles du projet sont des `$queryRaw` (cumuls, `GROUP BY`, bornes de dates).
→ Soit des tests d'intégration sur une base Postgres de test, soit — a minima — des scénarios
manuels explicites dans le cahier de tests. Le module s'appelle « Qualité de développement » :
c'est exactement le genre d'argument à présenter à la soutenance.

### 6.3 Trésorerie : cumul par devise — `prismaTreasuryRepository.ts:28-36`

Le `GROUP BY e.siren, e."raisonSociale", r.devise` produit **une ligne par devise** : une entreprise
ayant des remises en EUR et en USD apparaîtrait deux fois, et `sumTreasury` additionnerait des
montants de devises différentes. Tout est en EUR aujourd'hui, donc invisible. → Décider (mono-devise
assumée, ou filtre de devise) et le documenter.

### 6.4 Code mort — `src/routes/roles.ts:36-41` et `views/a-venir.ejs`

Tous les liens de menu ont désormais un écran réel : la boucle « écrans pas encore développés »
n'est plus atteignable (confirmé par la couverture, ligne 39 jamais exécutée). À supprimer, avec la vue.

### 6.5 Couverture faussée par le code généré — `jest.config.js:7`

`collectCoverageFrom: ['src/**/*.ts']` inclut `src/generated/` (client Prisma). Ajouter
`'!src/generated/**'` pour que le chiffre de couverture soit exploitable dans le cahier de tests.

### 6.6 Feuille de style monolithique — `public/css/style.css` (1 676 lignes)

Un seul fichier, bientôt édité par 5 personnes en parallèle : conflits Git garantis. À découper
(base / composants / écrans) **avant** que les 3 nouveaux membres commencent.

### 6.7 Protection CSRF

Les formulaires POST (connexion, création/suppression de compte) n'ont pas de jeton anti-CSRF.
Le `sameSite: 'lax'` du cookie bloque déjà les POST inter-sites, donc le risque réel est faible :
ce n'est pas un correctif urgent, **mais c'est un point à savoir expliquer** si le Product Owner
ou le jury pose la question. À mentionner dans le dossier de conception.

### 6.8 Suppression d'un compte client — `prismaUserRepository.ts:46-49`

Supprimer un compte supprime l'utilisateur mais conserve l'entreprise, ses remises et ses transactions.
C'est très probablement le comportement souhaité (on ne détruit pas des données comptables), mais
ce n'est écrit nulle part. → Une phrase dans le dossier de conception.

### 6.9 Cohérence mineure entre contrôleurs

`treasuryController.ts:64` construit une URL à partir de `req.path`, `statsController.ts:74` à partir
de `req.baseUrl + req.path`. Les deux fonctionnent ici, mais autant uniformiser.

### 6.10 `innerHTML` dans le tableau des motifs — `public/js/statistiques.js:71-77`

Le libellé est correctement inséré en `textContent` (commentaire explicite à l'appui), mais le reste
de la ligne est construit par concaténation HTML. Données non contrôlables par l'utilisateur,
donc sans risque réel : à uniformiser par confort de relecture.

### 6.11 Version de Node incohérente entre README et CI

Le README annonce « Node.js LTS 20+ » ; la CI tourne en **Node 24** parce que `npm ci` refuse le
lockfile avec npm 10 (commentaire explicite dans `.github/workflows/ci.yml:17-19`). Un membre qui
installe Node 20 ou 22 sera bloqué dès `npm ci`. → Corriger le README et ajouter un bloc
`"engines": { "node": ">=24" }` dans `package.json`.

### 6.12 Fins de ligne : `prettier --check` échoue en local sous Windows

Avec `core.autocrlf=true` (la configuration par défaut sous Windows), `npx prettier --check .`
signale **48 fichiers** alors que la CI est verte : ce sont uniquement des CRLF, aucun problème de
style réel (vérifié : `npx prettier --check --end-of-line auto .` passe). Sans correction, chacun va
« réparer » du formatage fantôme et polluer les diffs. → Ajouter un `.gitattributes` avec
`* text=auto eol=lf`, ou `"endOfLine": "auto"` dans `.prettierrc.json`.

### 6.13 Piège au premier clone : `npx prisma generate`

Sur une machine fraîche, `npx tsc --noEmit` sort **19 erreurs** du type
`Property 'utilisateur' does not exist on type 'PrismaClient'` tant que le client Prisma n'a pas été
généré (le dossier `src/generated/` n'est pas versionné, à juste titre). C'est normal, mais c'est
le premier mur que rencontreront les 3 nouveaux membres. → Une ligne de dépannage dans le README.

### 6.14 Bruit de dépôt

- 72 fichiers versionnés sous `.claude/skills/**` (documentation d'outil), soit plus que les
  45 fichiers de `src/`. À envisager de sortir du dépôt.
- `docs/claude_session.txt` : fichier personnel de 52 octets traînant dans `docs/`, à supprimer.
- `README.md` ne référence pas `docs/planning-gantt.md` dans sa section Documentation, alors que
  `CLAUDE.md` impose de tenir le README à jour à chaque modification.

### 6.15 Traçabilité des contributions — **le point le plus important pour la note**

`git shortlog` remonte **4 identités Git pour ce qui semble être 2 personnes** :

| Identité                                       | Commits |
| ---------------------------------------------- | ------- |
| `floxi9314 <cheikhnasser93@gmail.com>`         | 14      |
| `flaxi9314 <flaxi9314@gmail.com>`              | 3       |
| `speedaru <esn4fre@gmail.com>`                 | 3       |
| `speedaru <165056498+speedaru@users.noreply…>` | 1       |

Sur ce poste, `user.name` n'est même pas configuré. Conséquence : l'historique Git — qui est la
principale preuve de « qui a fait quoi » lors de la soutenance — est illisible, et **3 membres sur 5
n'y apparaissent pas du tout**. → Chacun configure une identité unique et stable, et surtout chacun
doit produire de vrais commits (voir §8).

### 6.16 Branche en attente

`origin/maj-role-floxi9314` contient un commit utile (« Ajout de Nasser CHEIKH comme
développeur/testeur », 1 ligne dans `equipe-et-planning.md`) mais a **17 commits de retard** sur `main`.
Aucun risque : une PR normale la fusionnera sans rien écraser. → À merger, puis supprimer la branche.

## 7. Écart entre le planning et la réalité

Nous sommes le **28/09/2026**, c'est-à-dire le dernier jour de la **Phase 1** selon
[`planning-gantt.md`](../planning-gantt.md). Or l'état réel du dépôt est le suivant :

| Phase prévue                               | Période prévue | État réel                                   |
| ------------------------------------------ | -------------- | ------------------------------------------- |
| Phase 1 — Socle & authentification (E6/E7) | 15/09 → 28/09  | ✅ Terminée (23/09)                         |
| Phase 2 — Cœur métier (E1/E2/E5)           | 29/09 → 26/10  | ✅ Terminée (23/09)                         |
| Phase 3 — Impayés (E3)                     | 27/10 → 09/11  | ✅ Terminée (23/09)                         |
| Phase 4 — Bonus (E4) + déploiement         | 10/11 → 23/11  | ⚠️ E4 terminé, **déploiement non commencé** |
| Phase 5 — Finalisation & soutenance        | 24/11 → 30/11  | ⏳ À venir                                  |

Le développement a donc **≈ 8 semaines d'avance**, mais **aucun livrable hors code n'est commencé** :

| Livrable (sujet)                             | État                                                |
| -------------------------------------------- | --------------------------------------------------- |
| 1. Application en HTTPS avec nom de domaine  | ❌ Non commencé (§5.3)                              |
| 2. Dossier de conception technique détaillée | ❌ Non commencé (le modèle est dans `docs/`)        |
| 3. Cahier de tests                           | ❌ Non commencé (158 tests auto, 0 scénario rédigé) |
| 4. PowerPoint de bilan                       | ❌ Non commencé                                     |
| 5. Manuel utilisateur (vidéo)                | ❌ Non commencé                                     |
| 6. Code source commenté                      | ✅ Fait, en continu                                 |

**Proposition de replanification** (à valider au prochain point d'équipe, et à reporter dans
`equipe-et-planning.md` et `planning-gantt.md` — les deux documents sont désormais faux) :

| Nouvelle phase                                      | Période       | Contenu                                                                            |
| --------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------- |
| Phase 2bis — Intégration de l'équipe & durcissement | 29/09 → 12/10 | Rôles pourvus, §5.1/5.2, §6.1/6.2, découpage CSS, chacun prend une vraie tâche     |
| Phase 3bis — Déploiement VPS                        | 13/10 → 26/10 | Nginx + HTTPS + domaine + PM2 + migrations + procédure écrite                      |
| Phase 4bis — Livrables écrits                       | 27/10 → 16/11 | Dossier de conception (MCD/MPD, archi, description par fonction) + cahier de tests |
| Phase 5bis — Finalisation                           | 17/11 → 30/11 | Vidéo, PowerPoint, bug bash, répétition de la démo                                 |

L'avance permet de faire ce que presque aucune équipe ne fait : **rédiger les livrables sans être
en retard sur le code**. C'est là que se gagnent les points d'un module « Qualité de développement ».

## 8. Ce que chacun fait ensuite

Rappel : 2 personnes ont contribué, et 3 rôles sur 5 ne sont pas encore attribués
(`equipe-et-planning.md` §1). **Priorité absolue : que les 3 membres restants aient une tâche
nominative cette semaine**, sinon l'écart technique deviendra impossible à rattraper pour eux,
et l'historique Git montrera une équipe à 2.

### Technical Leader — **Iegor**

1. **Durcir la configuration de production** (§5.1) : store de session Postgres, `cookie.secure`,
   `trust proxy`, échec au démarrage si `SESSION_SECRET` manque. _≈ 1/2 journée._
2. **Déployer sur le VPS** (§5.3) : Nginx + Let's Encrypt + PM2 + `prisma migrate deploy` + nom de
   domaine, puis **écrire la procédure** dans `docs/deploiement.md` et une section README. _≈ 2 jours._
3. Trancher les deux règles de gestion ouvertes (§6.1 définition de l'impayé, §6.3 devise) et les
   écrire dans le dossier de conception.
4. Débloquer l'environnement des 3 nouveaux (§6.11 Node 24, §6.12 `.gitattributes`, §6.13 `prisma generate`)
   — ces trois corrections leur évitent une journée perdue chacun.
5. Relire les PR des nouveaux arrivants : c'est la mission principale du rôle à partir de maintenant.

### Développeur·se / testeur·se — **Nasser CHEIKH** (`floxi9314`)

1. Faire merger `maj-role-floxi9314` (§6.16), puis supprimer la branche.
2. **Tests d'intégration des repositories Prisma** (§6.2) sur une base Postgres de test : c'est le
   plus gros trou de qualité du projet, et la personne qui connaît le mieux le code est la mieux
   placée. _≈ 2 jours._
3. Corriger le seed pour qu'il soit relatif à la date du jour (§5.2) — critique pour la démo.
4. Nettoyer : code mort (§6.4), configuration de couverture (§6.5), `docs/claude_session.txt` (§6.14).

### Scrum Master — **à pourvoir**

1. **Reprendre la main sur le planning** : reporter la replanification du §7 dans
   `equipe-et-planning.md` et `planning-gantt.md` (les deux sont faux depuis le 23/09).
2. Créer le tableau de backlog GitHub Projects et y transposer les US du backlog produit **avec le
   statut réel** (tout en « Done » sauf les livrables) : ce tableau est une pièce du dossier de conception.
3. Organiser le point de choix des rôles et **répartir nominativement** les tâches de cette liste.
4. Lancer le **cahier de tests** : créer `docs/cahier-de-tests.md` avec le format des scénarios
   (ID, profil, préconditions, étapes, résultat attendu, résultat obtenu) et un premier scénario
   d'exemple, pour que les autres n'aient qu'à remplir.
5. Ouvrir le squelette du PowerPoint de bilan et commencer à noter les décisions au fil de l'eau
   (sinon tout sera à reconstituer fin novembre).

### Développeur·se / testeur·se n°2 — **à pourvoir**

Profil « prise en main en douceur », sur du code isolé :

1. **Découper `public/css/style.css`** (§6.6) en fichiers thématiques — tâche sans risque fonctionnel,
   qui oblige à lire toutes les vues : la meilleure façon de découvrir le projet.
2. Rédiger les **scénarios de test manuels des Epics 1 et 2** (trésorerie, remises) dans le cahier
   de tests, et les exécuter réellement en notant les résultats.
3. Uniformiser les deux petits points de cohérence (§6.9, §6.10) : première PR simple, relue par le TL.

### Développeur·se / testeur·se n°3 — **à pourvoir**

1. Rédiger les **scénarios de test manuels des Epics 3, 4, 5 et 7** (impayés, statistiques, exports,
   droits d'accès), en particulier les cas négatifs : « un client tente d'accéder aux remises d'un
   autre SIREN en modifiant l'URL → refusé ».
2. **Vérifier les exports en conditions réelles** : ouvrir les XLS dans Excel et LibreOffice, les CSV
   en français, contrôler l'accentuation et le séparateur, et les PDF en paysage — c'est fonctionnel
   mais jamais vérifié à l'œil sur toutes les combinaisons.
3. Se porter volontaire pour le **manuel utilisateur en vidéo** (livrable 5) : préparer le script de
   la démo maintenant, l'enregistrer une fois le site déployé.

### Toute l'équipe

- Configurer une identité Git propre et unique (§6.15) : `git config user.name "Prénom Nom"` et
  `git config user.email "<email GitHub>"`.
- Une branche + une PR par tâche, relue par au moins une autre personne (règle déjà écrite dans
  `CLAUDE.md`) — à appliquer **strictement** à partir de maintenant, c'est une preuve directe de
  qualité de processus pour la soutenance.

## 9. Les 5 actions immédiates

| #   | Action                                                                     | Qui          | Quand           |
| --- | -------------------------------------------------------------------------- | ------------ | --------------- |
| 1   | Attribuer les 3 rôles restants et donner une tâche nominative à chacun     | Scrum Master | Cette semaine   |
| 2   | Corriger le seed pour qu'il suive la date du jour (§5.2)                   | Nasser       | Cette semaine   |
| 3   | Mettre le planning à jour (§7) — il est faux depuis 5 jours                | Scrum Master | Cette semaine   |
| 4   | Débloquer l'environnement des nouveaux (Node 24, `.gitattributes`, README) | Iegor        | Cette semaine   |
| 5   | Démarrer le déploiement VPS : DNS + certificat d'abord (§5.3)              | Iegor        | Sous 2 semaines |

---

_Revue réalisée le 28/09/2026 sur le commit `6ab0f1a` de `main`._
