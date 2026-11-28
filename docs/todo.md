# TODO — suites de la revue de code du 28/09/2026

Liste des points de la [revue de code](reports/revue-de-code-2026-09-28.md) qui **n'ont pas été
corrigés immédiatement**, parce qu'ils demandent une décision d'équipe, un accès au serveur, ou un
vrai travail de développement qui mérite sa propre branche et sa propre relecture.

Chaque tâche indique : la référence dans la revue, pourquoi elle est reportée, ce qu'il faut faire,
et qui est le mieux placé pour la prendre. **Une tâche = une branche = une PR.**

> Ce qui a déjà été corrigé le 28/09 est listé en fin de document (§5), pour ne pas le refaire.

## 1. Bloquant avant la mise en production

### 1.1 Déployer sur le VPS — _revue §5.3_

**Pourquoi reporté** : demande un accès au serveur, un nom de domaine et des décisions
d'infrastructure. C'est le livrable n°1 du sujet et le seul qui ne se rattrape pas en une soirée.

- [ ] Choisir et acheter/pointer le **nom de domaine**, configurer le DNS vers le VPS
- [ ] Installer PostgreSQL sur le VPS, créer la base et un utilisateur dédié (pas `postgres`)
- [ ] Déployer l'application : `npm ci --omit=dev`, `npx prisma generate`, `npx prisma migrate deploy`, `npm run build`
- [ ] Créer le `.env` de production : `DATABASE_URL`, `SESSION_SECRET` (aléatoire, 32 octets), `PORT`, **`NODE_ENV=production`**
- [ ] PM2 : `ecosystem.config.js`, démarrage automatique au boot (`pm2 startup` + `pm2 save`)
- [ ] Nginx en reverse proxy vers le port Node + HTTPS via Let's Encrypt (Certbot), redirection HTTP → HTTPS
- [ ] Vérifier après déploiement : connexion OK, cookie de session marqué `Secure`, session conservée après `pm2 restart`
- [ ] **Écrire la procédure** dans `docs/deploiement.md` + une section « Déploiement » dans le `README.md`

> ⚠️ `NODE_ENV=production` n'est pas optionnel : c'est lui qui active le cookie `secure`, le
> `trust proxy` et le stockage des sessions en base (voir §5 ci-dessous). Sans lui, l'application
> tourne en configuration de développement sur le serveur.

**Pour qui** : Technical Leader (Iegor). **Estimation** : ~2 jours.

### 1.2 Comptes réels de production — _revue §5.4_

**Pourquoi reporté** : c'est une décision d'équipe, pas du code.

- [ ] Décider qui crée le compte Admin et le compte Product Owner en production, et comment
      (script dédié ? `prisma studio` ? insertion manuelle ?)
- [ ] Définir les mots de passe réels (le seed de démo est désormais **bloqué** si `NODE_ENV=production`)
- [ ] Créer les comptes clients de démonstration à présenter au Product Owner le 30/11

**Pour qui** : Technical Leader + Scrum Master. **Estimation** : 1 h.

## 2. Développement à planifier

### 2.1 Gestion du multi-devises — _revue §6.3_ — **décision prise le 28/09**

**Décision** : on gère réellement plusieurs devises (et non « mono-devise EUR assumée »).

**Pourquoi reporté** : ce n'est pas une correction, c'est une **fonctionnalité transverse** qui
touche 4 écrans, les 5 rapports exportés, les graphiques et les tests associés. Fait à la va-vite,
elle produirait des totaux faux d'une autre manière. Elle mérite une branche et une relecture.

Problème actuel : `prismaTreasuryRepository` groupe déjà par devise (donc une entreprise
multi-devises apparaît en plusieurs lignes), mais `sumTreasury` additionne ces lignes **toutes
devises confondues** et l'affichage force « EUR ». Aujourd'hui invisible : le jeu de données est
100 % EUR.

Plan proposé :

- [ ] `treasuryService.sumTreasury` → renvoyer **un total par devise** (`{ devise, transactionCount, totalAmount }[]`)
- [ ] `views/tresorerie.ejs` → une ligne de total par devise dans le `<tfoot>`, et l'indicateur
      « Solde total » affiché par devise (ou masqué s'il y en a plusieurs)
- [ ] `services/export/reports.ts` → `treasuryReport` : une ligne de total par devise ;
      `unpaidReport` / `unpaidSummaryReport` : retirer le `'EUR'` codé en dur
- [ ] Ajouter un **filtre « Devise »** aux écrans trésorerie, remises et impayés
- [ ] Statistiques : décider si le graphique cumule les devises (à éviter) ou en impose une seule
- [ ] Page d'accueil (`routes/business.ts`, indicateur `balance`) : même traitement
- [ ] Faire produire au seed quelques remises en USD/GBP, sinon rien n'est réellement testé
- [ ] Tests : compléter `tests/treasury.test.ts` et `tests/exports.test.ts` avec un cas multi-devises

**Pour qui** : un·e développeur·se, en binôme avec le Technical Leader. **Estimation** : ~1 jour.

### 2.2 Tests d'intégration des repositories Prisma — _revue §6.2_

**Pourquoi reporté** : demande une base PostgreSQL de test et une décision sur la CI (service
Postgres dans GitHub Actions). C'est le plus gros trou de qualité du projet : les 5 repositories
sont couverts entre 15 % et 31 %, et **aucun test ne vérifie une seule requête SQL réelle** — alors
que les 3 requêtes les plus complexes sont des `$queryRaw` écrites à la main.

- [ ] Ajouter un service `postgres` au workflow GitHub Actions + une `DATABASE_URL` de test
- [ ] Script de préparation : `prisma migrate deploy` + jeu de données minimal et déterministe
- [ ] Tests par repository : filtres (SIREN, raison sociale, bornes de dates), cumuls, tri,
      pagination, et surtout le **filtrage par SIREN du client** sur des données réelles
- [ ] Séparer les commandes : `npm test` (rapide, sans base) et `npm run test:integration`

**Pour qui** : Nasser (connaît le mieux le code métier). **Estimation** : ~2 jours.

### 2.3 Découper `public/css/style.css` — _revue §6.6_

**Pourquoi reporté** : volontairement gardé comme **tâche d'intégration** pour un nouveau membre —
c'est mécanique, sans risque fonctionnel, et ça oblige à lire toutes les vues. À faire **avant** que
plusieurs personnes modifient le CSS en parallèle, sinon les conflits Git sont garantis.

- [ ] Découper les 1 675 lignes en fichiers thématiques (base / composants / écrans / impression / responsive)
- [ ] Les charger depuis `views/partials/head.ejs` (ou concaténer, mais garder l'ordre des cascades)
- [ ] Vérifier chaque écran avant/après, y compris l'affichage mobile et les feuilles d'impression PDF

**Pour qui** : Développeur·se n°2 (première PR). **Estimation** : ~1 jour.

### 2.4 Documenter la protection CSRF — _revue §6.7_ — **décision prise le 28/09**

**Décision** : pas de jetons anti-CSRF, on documente la protection existante.

Le cookie de session est en `sameSite: 'lax'` : le navigateur ne l'envoie pas sur un POST venant
d'un autre site, ce qui bloque les attaques CSRF sur nos 4 formulaires. Un commentaire a été ajouté
dans `src/app.ts`, il reste à l'expliquer dans le livrable.

- [ ] Paragraphe « Sécurité » du dossier de conception : sessions, `httpOnly`, `sameSite`, `secure`,
      hachage bcrypt, blocage après 3 échecs, contrôle d'accès par profil
- [ ] Savoir répondre à la question en soutenance (c'est un classique du jury)

**Pour qui** : Technical Leader. **Estimation** : 1 h.

## 3. Organisation de l'équipe

### 3.1 Identités Git — _revue §6.15_

L'historique contient **4 identités Git pour 2 personnes**, et 3 membres n'y apparaissent pas.
C'est la principale preuve de « qui a fait quoi » à la soutenance.

- [ ] Chacun configure, dans le dépôt : `git config user.name "Prénom Nom"` et
      `git config user.email "<email du compte GitHub>"`
- [ ] Vérifier avec `git log --format='%an <%ae>' -5` avant de pousser
- [ ] Ajouter la consigne à la section « Workflow de contribution » du README

### 3.2 Fusionner la branche `maj-role-floxi9314` — _revue §6.16_

1 commit utile (rôle de Nasser CHEIKH dans `equipe-et-planning.md`), 17 commits de retard sur `main`.
Aucun risque d'écrasement : une PR normale la fusionne proprement.

- [ ] Ouvrir la PR, la faire relire, merger, puis supprimer la branche

### 3.3 Attribuer les 3 rôles restants

- [ ] Scrum Master + 2 développeur·se·s : compléter le tableau de `equipe-et-planning.md` §1
- [ ] Donner à chacun une tâche nominative de cette liste **cette semaine**

### 3.4 Mettre le planning à jour

`equipe-et-planning.md` §3 et `planning-gantt.md` sont faux depuis le 23/09 (≈ 8 semaines d'avance).

- [ ] Reporter la replanification proposée au §7 de la revue de code
- [ ] Mettre à jour le diagramme de Gantt en conséquence

### 3.5 Trancher : garder `.claude/skills/` dans le dépôt ? — _revue §6.14_

72 fichiers versionnés (plus que les 45 fichiers de `src/`), installés automatiquement par Prisma.
Utiles à ceux qui utilisent un assistant de code, inutiles aux autres.

- [ ] Décider en équipe : garder, ou retirer du suivi Git (`git rm -r --cached .claude/skills`)

## 4. Livrables du sujet (aucun commencé)

- [ ] **Application en HTTPS avec nom de domaine** → §1.1
- [ ] **Dossier de conception technique détaillée** (modèle fourni dans `docs/`) : macro-planning,
      architecture, MCD/MPD depuis `prisma/schema.prisma`, description technique par fonction,
      règles de gestion (définition de l'impayé, suppression de compte, devises, sécurité)
- [ ] **Cahier de tests** : créer `docs/cahier-de-tests.md` (ID, profil, préconditions, étapes,
      résultat attendu, résultat obtenu), puis un jeu de scénarios par epic, exécutés et consignés
- [ ] **PowerPoint de bilan** : organisation, déroulement, résultats — à alimenter au fil de l'eau
- [ ] **Manuel utilisateur en vidéo** : écrire le script maintenant, tourner une fois le site déployé
- [ ] **Code source commenté** : déjà fait en continu ✅

## 5. Déjà corrigé le 28/09 (ne pas refaire)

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
| §6.14 Bruit de dépôt                      | `docs/claude_session.txt` ignoré, `.claude/skills/` exclu de Prettier                                                                                   |

---

_Créé le 28/09/2026 à la suite de la revue de code. À tenir à jour au fil des sprints._
