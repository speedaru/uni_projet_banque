# TODO — suites de la revue de code du 26/11/2026

Liste des points de la [revue de code](reports/revue-de-code-2026-11-26.md) qui **n'ont pas été
corrigés immédiatement**, parce qu'ils demandent une décision d'équipe, un accès au serveur, ou un
vrai travail de développement qui mérite sa propre branche et sa propre relecture.

Chaque tâche indique : la référence dans la revue, pourquoi elle est reportée, ce qu'il faut faire,
et qui est le mieux placé pour la prendre. **Une tâche = une branche = une PR.**

> Ce qui a déjà été corrigé dans la foulée de la revue (28/11) est listé en fin de document (§5),
> pour ne pas le refaire.

## 1. Bloquant avant la mise en production

### 1.1 Déployer sur le VPS — _revue §5.3_

**Pourquoi reporté** : demande un accès au serveur, un nom de domaine et des décisions
d'infrastructure. C'est le livrable n°1 du sujet et le seul qui ne se rattrape pas en une soirée.

**Fait le 30/11** — procédure et état du serveur dans [`deploiement.md`](deploiement.md).

- [x] Choisir et pointer le **nom de domaine** (`portail-monetique.duckdns.org`)
- [x] PostgreSQL : base et utilisateur dédié (pas `postgres`)
- [x] Déployer l'application : `npm ci` (complet : la compilation a besoin des dépendances de
      développement), `npx prisma generate`, `npx prisma migrate deploy`, `npm run build`
- [x] Créer le `.env` de production : `DATABASE_URL`, `SESSION_SECRET` (aléatoire, 32 octets), `PORT`, **`NODE_ENV=production`**
- [x] PM2 : `ecosystem.config.js`, démarrage automatique au boot (`pm2 startup` + `pm2 save`)
- [x] Apache en reverse proxy (à la place de Nginx) + HTTPS via Let's Encrypt, redirection HTTP → HTTPS
- [x] Vérifier après déploiement : connexion OK, cookie de session marqué `Secure`, session conservée après `pm2 restart`
- [x] **Écrire la procédure** dans `docs/deploiement.md` + une section « Déploiement » dans le `README.md`
- [ ] Vérifier le retour de l'application après un redémarrage complet du serveur

> ⚠️ `NODE_ENV=production` n'est pas optionnel : c'est lui qui active le cookie `secure`, le
> `trust proxy` et le stockage des sessions en base (voir §5 ci-dessous). Sans lui, l'application
> tourne en configuration de développement sur le serveur.

**Pour qui** : Technical Leader (Iegor). **Estimation** : ~2 jours.

### 1.2 Comptes réels de production — _revue §5.4_

**Pourquoi reporté** : c'est une décision d'équipe, pas du code.

- [x] Décider qui crée le compte Admin et le compte Product Owner en production, et comment
      (script dédié ? `prisma studio` ? insertion manuelle ?)
- [x] Définir les mots de passe réels (le seed de démo est désormais **bloqué** si `NODE_ENV=production`)
- [x] Créer les comptes clients de démonstration à présenter au Product Owner
- [ ] Créer ces comptes sur le serveur de production ([`production-comptes.md`](production-comptes.md))

**Pour qui** : Technical Leader + Scrum Master. **Estimation** : 1 h.

## 2. Développement à planifier

### 2.1 Gestion du multi-devises — _revue §6.3_ — **décision prise le 26/11**

**Décision** : on gère réellement plusieurs devises (et non « mono-devise EUR assumée »).

**Pourquoi reporté** : ce n'est pas une correction, c'est une **fonctionnalité transverse** qui
touche 4 écrans, les 5 rapports exportés, les graphiques et les tests associés. Faite à la va-vite,
elle produirait des totaux faux d'une autre manière. Elle mérite une branche et une relecture.

Problème actuel : `prismaTreasuryRepository` groupe déjà par devise (donc une entreprise
multi-devises apparaît en plusieurs lignes), mais `sumTreasury` additionne ces lignes **toutes
devises confondues** et l'affichage force « EUR ». Aujourd'hui invisible : le jeu de données est
100 % EUR.

Plan proposé :

- [x] `treasuryService.sumTreasury` → renvoyer **un total par devise** (`{ devise, transactionCount, totalAmount }[]`)
- [x] `views/tresorerie.ejs` → une ligne de total par devise dans le `<tfoot>`, et l'indicateur
      « Solde total » affiché par devise (ou masqué s'il y en a plusieurs)
- [x] `services/export/reports.ts` → `treasuryReport` : une ligne de total par devise ;
      `unpaidReport` / `unpaidSummaryReport` : retirer le `'EUR'` codé en dur
- [x] Ajouter un **filtre « Devise »** aux écrans trésorerie, remises et impayés
- [x] Statistiques : décider si le graphique cumule les devises (à éviter) ou en impose une seule
- [x] Page d'accueil (`routes/business.ts`, indicateur `balance`) : même traitement
- [x] Faire produire au seed quelques remises en USD/GBP, sinon rien n'est réellement testé
- [x] Tests : compléter `tests/treasury.test.ts` et `tests/exports.test.ts` avec un cas multi-devises

**Pour qui** : un·e développeur·se, en binôme avec le Technical Leader. **Estimation** : ~1 jour.

### 2.2 Tests d'intégration des repositories Prisma — _revue §6.2_

**Pourquoi reporté** : demande une base PostgreSQL de test et une décision sur la CI (service
Postgres dans GitHub Actions). C'est le plus gros trou de qualité du projet : les 5 repositories
sont couverts entre 15 % et 31 %, et **aucun test ne vérifie une seule requête SQL réelle** — alors
que les 3 requêtes les plus complexes sont des `$queryRaw` écrites à la main.

- [x] Ajouter un service `postgres` au workflow GitHub Actions + une `DATABASE_URL` de test
- [x] Script de préparation : `prisma migrate deploy` + jeu de données minimal et déterministe
- [x] Tests par repository : filtres (SIREN, raison sociale, bornes de dates), cumuls, tri,
      pagination, et surtout le **filtrage par SIREN du client** sur des données réelles
- [x] Séparer les commandes : `npm test` (rapide, sans base) et `npm run test:integration`

**Pour qui** : Nassim (connaît le mieux le code métier). **Estimation** : ~2 jours.

### 2.3 Découper `public/css/style.css` — _revue §6.6_

**Pourquoi reporté** : volontairement gardé comme **tâche d'intégration** — c'est
mécanique, sans risque fonctionnel, et ça oblige à lire toutes les vues. À faire avant que
plusieurs personnes modifient le CSS en parallèle, sinon les conflits Git sont garantis.

- [x] Découper les 1 675 lignes en fichiers thématiques (base / composants / écrans / impression / responsive)
- [x] Les charger depuis `views/partials/head.ejs` (ou concaténer, mais garder l'ordre des cascades)
- [x] Vérifier chaque écran avant/après, y compris l'affichage mobile et les feuilles d'impression PDF

**Pour qui** : Développeur·se n°2 (première PR). **Estimation** : ~1 jour.

### 2.4 Documenter la protection CSRF — _revue §6.7_ — **décision prise le 26/11**

**Décision** : pas de jetons anti-CSRF, on documente la protection existante.

Le cookie de session est en `sameSite: 'lax'` : le navigateur ne l'envoie pas sur un POST venant
d'un autre site, ce qui bloque les attaques CSRF sur nos 4 formulaires. Un commentaire a été ajouté
dans `src/app.ts`, il reste à l'expliquer dans le livrable.

- [x] Paragraphe « Sécurité » du dossier de conception : sessions, `httpOnly`, `sameSite`, `secure`,
      hachage bcrypt, blocage après 3 échecs, contrôle d'accès par profil
- [x] Savoir répondre à la question en soutenance (c'est un classique du jury)

**Pour qui** : Technical Leader. **Estimation** : 1 h.

## 3. Organisation de l'équipe

### 3.1 Tableau de backlog GitHub Projects — _revue §8 (Scrum Master)_

- [x] Créer le tableau et y transposer les US du backlog produit avec le **statut réel**
      (épics en « Done », livrables en « To do ») : c'est une pièce du dossier de conception
- [x] Y ranger les tâches de ce document, assignées nominativement

### 3.2 Mettre le planning à jour

`equipe-et-planning.md` §3 et `planning-gantt.md` doivent refléter le plan des livrables
proposé au §7 de la revue de code (déploiement et livrables dans la marge jusqu'au 15/12).

- [x] Reporter le plan du §7 de la revue
- [x] Mettre à jour le diagramme de Gantt en conséquence

## 4. Livrables du sujet (aucun commencé)

- [x] **Application en HTTPS avec nom de domaine** → §1.1
- [ ] **Dossier de conception technique détaillée** (modèle fourni dans `docs/`) : macro-planning,
      architecture, MCD/MPD depuis `prisma/schema.prisma`, description technique par fonction,
      règles de gestion (définition de l'impayé, suppression de compte, devises, sécurité)
- [x] **Cahier de tests** : `docs/cahier-de-tests.md` créé, scénarios par epic exécutés et preuves
      rangées dans `docs/preuves-tests/` (campagne C5 des 28–29/11)
- [ ] **PowerPoint de bilan** : organisation, déroulement, résultats — à alimenter au fil de l'eau
- [ ] **Manuel utilisateur en vidéo** : écrire le script maintenant, tourner une fois le site déployé
- [ ] **Code source commenté** : déjà fait en continu ✅

## 5. Déjà corrigé dans la foulée de la revue (28/11, ne pas refaire)

| Point de la revue                         | Correction apportée                                                                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| §5.1 Session non prod-ready               | Cookie `secure`, `trust proxy`, échec au démarrage si `SESSION_SECRET` manque, et sessions stockées en PostgreSQL via `connect-pg-simple` en production |
| §5.2 Données de démo figées               | Le seed génère désormais les **5 derniers mois jusqu'à aujourd'hui** : les écrans « 4 mois glissants » resteront remplis le jour de la démo             |
| §5.4 Comptes de démo en production        | Le seed refuse de s'exécuter si `NODE_ENV=production`                                                                                                   |
| §6.1 Deux définitions de l'« impayé »     | Les statistiques se basent sur la table `Impaye` (comme la recherche d'impayés) et non plus sur le signe du montant                                     |
| §6.4 Code mort                            | `views/a-venir.ejs`, la boucle de secours de `routes/roles.ts` et le CSS associé supprimés                                                              |
| §6.5 Couverture faussée                   | `src/generated/**` exclu de `collectCoverageFrom`                                                                                                       |
| §6.8 Suppression de compte non documentée | Règle de gestion écrite en commentaire dans `prismaUserRepository.ts`                                                                                   |
| §6.9 Incohérence d'URL                    | `treasuryController` utilise `req.baseUrl + req.path` comme `statsController`                                                                           |
| §6.10 `innerHTML`                         | Le tableau des motifs est construit sans `innerHTML`, tout est inséré en texte                                                                          |
| §6.11 Version de Node                     | README aligné sur Node 24 + `engines` dans `package.json` + tableau de dépannage                                                                        |
| §6.12 Fins de ligne Windows               | `.gitattributes` (`eol=lf`) + `endOfLine: "auto"` dans `.prettierrc.json`                                                                               |
| §6.13 Piège du premier clone              | Section « En cas de problème » du README (`npx prisma generate`)                                                                                        |

---

_Créé le 26/11/2026 à la suite de la revue de code. À tenir à jour au fil des sprints._
