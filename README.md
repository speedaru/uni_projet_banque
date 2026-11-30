# Portail Web Monétique — Projet BUT2

Portail Web permettant aux clients d'une banque (e-commerçants, commerçants, artisans) de consulter leur activité monétique : annonces de trésorerie, recherche de remises, recherche d'impayés, statistiques et export de rapports (CSV, XLS, PDF).

Projet réalisé dans le cadre du module **Qualité de développement** (BUT2, IUT de Champs — Université Gustave Eiffel).

Pour le contexte complet (sujet, backlog, choix techniques détaillés, modèle de données, architecture), voir [`docs/scope-and-stack.fr.md`](docs/scope-and-stack.fr.md).

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Déploiement](#déploiement)
- [Structure du projet](#structure-du-projet)
- [Workflow de contribution](#workflow-de-contribution)
- [Documentation](#documentation)
- [Équipe](#équipe)

## Fonctionnalités

| Écran                           | Profils    | Contenu                                                                                                                                        |
| ------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Connexion (Epic 6)              | Tous       | Bouton « œil », bandeau « dernier essai » après 2 échecs, identifiant bloqué 5 min au 3e échec                                                 |
| Accueil                         | PO, Client | Indicateurs : solde global, impayés et taux d'impayés sur 4 mois, comptes en négatif (PO)                                                      |
| Annonces de trésorerie (Epic 1) | PO, Client | Filtres SIREN / raison sociale / date de valeur / devise, tri par SIREN ou montant, soldes négatifs en rouge, graphique d'évolution sur 4 mois |
| Recherche de remises (Epic 2)   | PO, Client | Filtres + N° de remise, nombre de résultats, lignes par page, détail des transactions dépliable                                                |
| Recherche des impayés (Epic 3)  | PO, Client | Filtres + N° de dossier, tri par montant, somme par SIREN (PO), couleurs par tranche de 100 €                                                  |
| Statistiques (Epic 4)           | PO, Client | 4 / 12 mois glissants ou plage de dates, histogramme ou courbe, comparaison au chiffre d'affaires, camembert par motif, impression / PDF       |
| Exports (Epic 5)                | PO, Client | XLS, CSV et PDF de chaque tableau, titre en majuscules et mention « EXTRAIT DU jj/mm/aaaa »                                                    |
| Comptes clients (Epic 7)        | Admin      | Création / suppression de comptes clients avec l'accord du Product Owner                                                                       |

Contrôle d'accès (Epic 7) : le client ne voit que les données de son SIREN (y compris en modifiant l'URL), l'admin n'a accès à aucune donnée métier.

## Prérequis

À installer sur votre machine avant de pouvoir travailler sur le projet :

| Outil                                              | Version conseillée  | À quoi ça sert                                                                                                            |
| -------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Node.js](https://nodejs.org/)                     | **24 ou plus**      | Exécute le serveur Express et tous les outils du projet (npm, TypeScript, Prisma...)                                      |
| npm                                                | Fourni avec Node.js | Gestionnaire de paquets — installe toutes les dépendances du projet                                                       |
| [Git](https://git-scm.com/)                        | Récente             | Gestion de version, travail en branches/PR                                                                                |
| [PostgreSQL](https://www.postgresql.org/download/) | 15+                 | Base de données relationnelle utilisée en local pour développer (une instance séparée est prévue sur le VPS pour la prod) |

> ⚠️ **Node 24 minimum, ce n'est pas indicatif** : avec Node 20 ou 22 (npm 10), `npm ci` refuse le
> `package-lock.json` du projet et l'installation échoue. C'est aussi la version utilisée par
> l'intégration continue.

**TypeScript** n'a pas besoin d'être installé séparément : il sera ajouté comme dépendance du projet (`npm install` s'en chargera). Si vous utilisez VS Code, le support TypeScript est déjà intégré, aucune extension n'est nécessaire pour ça.

### Extensions VS Code conseillées

Installez :

- **ESLint** (`dbaeumer.vscode-eslint`)
- **Prettier - Code formatter** (`esbenp.prettier-vscode`)
- **Prisma** (`Prisma.prisma`) — coloration syntaxique pour `schema.prisma`

### Vérifier votre installation

```bash
node -v      # doit afficher v24.x ou plus récent
npm -v
git --version
psql --version
```

### En cas de problème

| Symptôme                                                                                  | Solution                                                                                                                    |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm ci` échoue en parlant du `package-lock.json`                                         | Vous êtes en Node 20 ou 22 : installez Node 24 (voir Prérequis)                                                             |
| Erreurs TypeScript du type `Property 'utilisateur' does not exist on type 'PrismaClient'` | Le client Prisma n'est pas généré (il n'est pas versionné) : lancez `npx prisma generate`                                   |
| `npx prettier --check .` signale des dizaines de fichiers juste après un clone            | Différence de fins de ligne Windows : c'est déjà géré par `.gitattributes` et `.prettierrc.json`, relancez `npm run format` |

## Installation

```bash
# 1. Cloner le dépôt
git clone <url-du-dépôt>
cd projet_banque

# 2. Installer les dépendances
# (Puppeteer télécharge son propre Chromium au passage, ça peut prendre quelques minutes.
#  Cette étape installe aussi automatiquement les git hooks, voir plus bas.)
npm install

# 3. Configurer les variables d'environnement à partir du template
cp .env.example .env
# puis éditer .env : renseigner la chaîne de connexion PostgreSQL locale, un vrai
# SESSION_SECRET (voir le commentaire dans .env.example pour le générer), etc.
# .env ne doit jamais être commité (il est dans .gitignore).

# 4. Générer le client Prisma et appliquer les migrations de base de données
npx prisma migrate dev

# 5. Créer les comptes et les données de démonstration (entreprises, remises, transactions, impayés)
npm run prisma:seed

# 6. Lancer le serveur en mode développement (rechargement automatique)
npm run dev
```

L'application est alors accessible sur `http://localhost:3000` (écran de connexion).

Comptes de démonstration créés par `npm run prisma:seed` (développement local uniquement) :

| Profil         | Identifiant | Mot de passe |
| -------------- | ----------- | ------------ |
| Administrateur | `admin`     | `admin123`   |
| Product Owner  | `po`        | `po123`      |
| Client         | `client`    | `client123`  |

### Scripts npm disponibles

| Commande                   | Effet                                                          |
| -------------------------- | -------------------------------------------------------------- |
| `npm run dev`              | Lance le serveur en mode développement (rechargement auto)     |
| `npm run build`            | Compile le TypeScript vers `dist/`                             |
| `npm start`                | Lance le serveur compilé (`dist/server.js`)                    |
| `npm run lint`             | Vérifie le code avec ESLint                                    |
| `npm run lint:fix`         | Corrige automatiquement ce qui peut l'être                     |
| `npm run format`           | Formate tout le projet avec Prettier                           |
| `npm test`                 | Lance les tests unitaires et d'écran (Jest, sans base)         |
| `npm run test:integration` | Lance les tests des dépôts Prisma sur une base PostgreSQL      |
| `npm run prisma:migrate`   | Crée/applique une migration de base de données                 |
| `npm run prisma:seed`      | Recrée les comptes et données de démonstration                 |
| `npm run demo:donnees`     | Charge les seules données fictives, sans aucun compte          |
| `npm run compte:creer`     | Crée un compte réel (admin, po ou client) sur la base ciblée   |
| `npm run prisma:studio`    | Ouvre Prisma Studio (interface visuelle de la base de données) |

Les tests d'intégration tournent sur une base PostgreSQL séparée (les tables sont vidées avant chaque
suite). Créez une base de test, renseignez `TEST_DATABASE_URL` et appliquez les migrations avant de
les lancer :

```bash
TEST_DATABASE_URL="postgresql://user:pass@localhost:5432/banque_test?schema=public" npx prisma migrate deploy
npm run test:integration
```

## Déploiement

Le portail est en ligne sur **https://portail-monetique.duckdns.org** (Apache, PM2 et PostgreSQL sur
un VPS). Installation, mise à jour et retrait : [`docs/deploiement.md`](docs/deploiement.md). Les
comptes de démonstration ci-dessus n'existent pas en production.

## Structure du projet

```
docs/            → documentation du projet (périmètre, stack, spécifications fournies)
src/
  routes/        → définitions de routes (par rôle : admin/po/client)
  controllers/   → gestion des requêtes/réponses
  services/      → logique métier et accès aux données (ex. UserRepository : Prisma en vrai, en mémoire dans les tests)
  middlewares/   → middlewares Express (ex. contrôle d'accès par profil)
  lib/           → utilitaires partagés (ex. client Prisma, menus de navigation par rôle)
  generated/     → code généré par Prisma, jamais commité
  app.ts         → configuration de l'application Express
  server.ts      → point d'entrée (démarre le serveur)
views/           → templates EJS (admin/, po/, client/ : pages de chaque espace ; partials/ : en-tête, menu, pied de page)
public/          → fichiers statiques (CSS, JS client)
prisma/          → schéma de base de données, migrations et seed (comptes et données de démonstration)
tests/           → tests automatisés ; helpers/ : application de test sans base ; integration/ : dépôts Prisma sur base réelle
```

Détail complet de l'architecture dans [`docs/scope-and-stack.fr.md`](docs/scope-and-stack.fr.md#6-architecture-générale).

## Workflow de contribution

Résumé des conventions pour bien démarrer :

### Branches et Pull Requests

- Une branche par user story/tâche (ex. `epic1-annonces-tresorerie`, `epic6-login`), jamais de commit direct sur `main`.
- Ouvrir une Pull Request vers `main` une fois la tâche prête ; au moins un⋅e autre membre de l'équipe relit avant de merger.
- `main` doit toujours rester déployable.

### Git hooks (installés automatiquement)

`npm install` installe aussi les hooks Git du projet (via [Husky](https://typicode.github.io/husky/), configuré dans `.husky/`) :

| Hook         | Ce qu'il fait                                                                    | Quand                 |
| ------------ | -------------------------------------------------------------------------------- | --------------------- |
| `pre-commit` | Lance ESLint (`--fix`) et Prettier sur les fichiers modifiés (via `lint-staged`) | À chaque `git commit` |
| `pre-push`   | Lance la suite de tests (`npm test`)                                             | À chaque `git push`   |

Si un hook échoue, le commit/push est bloqué — corrigez le problème signalé (ou lancez `npm run lint:fix` / `npm run format`) puis réessayez. Ne contournez pas les hooks avec `--no-verify` sauf cas exceptionnel discuté avec l'équipe.

Si `npm install` a été lancé avant que les hooks existent, relancez simplement `npm install` (ou `npx husky`) pour les (ré)installer.

### Intégration continue (CI)

Chaque Pull Request déclenche automatiquement un workflow GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) qui vérifie le lint, le format, la génération du client Prisma, la compilation et les tests. Une PR ne doit pas être mergée tant que la CI n'est pas verte.

### Convention de commit

Pas de format imposé (pas de préfixe Epic/US obligatoire) — un message clair et descriptif suffit.

## Documentation

- [`docs/scope-and-stack.fr.md`](docs/scope-and-stack.fr.md) — périmètre fonctionnel, stack technique, modèle de données, stratégie de tests, déploiement (version française)
- [`docs/scope-and-stack.md`](docs/scope-and-stack.md) — même contenu, version anglaise
- [`docs/equipe-et-planning.md`](docs/equipe-et-planning.md) — rôles de l'équipe, responsabilités, phases du projet et planning
- [`docs/planning-gantt.md`](docs/planning-gantt.md) — macro-planning (prévu et réalisé) sous forme de diagramme de Gantt, avec une version image `planning-gantt.png`
- [`docs/cahier-de-tests.md`](docs/cahier-de-tests.md) — cahier de tests (scénarios, cas, exécutions, anomalies), preuves dans `docs/preuves-tests/`
- [`docs/securite.md`](docs/securite.md) — choix de sécurité et limites, base du paragraphe « Sécurité » du dossier
- [`docs/deploiement.md`](docs/deploiement.md) — mise en production : architecture du serveur, mise à jour, surveillance, retrait
- [`docs/production-comptes.md`](docs/production-comptes.md) — procédure de création des comptes réels de production
- [`docs/backlog-suivi.md`](docs/backlog-suivi.md) — tableau de backlog et statut réel des user stories
- [`docs/reports/`](docs/reports/) — revues de code et points d'avancement datés
- [`docs/todo.md`](docs/todo.md) — tâches en attente issues de la dernière revue (qui fait quoi ensuite)
- [`docs/`](docs/) — documents fournis par le Product Owner (sujet, spécifications fonctionnelles, backlog produit)
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — pipeline d'intégration continue

## Équipe

Équipe de 5 : 1 Scrum Master, 1 Technical Leader, 3 Développeurs/testeurs. Tout le monde participe au développement, aux tests et à la rédaction des livrables. Détail des rôles, des responsabilités et du planning par phase dans [`docs/equipe-et-planning.md`](docs/equipe-et-planning.md).

| Rôle                        | Membre        |
| --------------------------- | ------------- |
| Technical Leader            | Iegor         |
| Scrum Master                | Nassim        |
| Développeur·se / testeur·se | Mohamed       |
| Développeur·se / testeur·se | Kyaz          |
| Développeur·se / testeur·se | Nasser CHEIKH |
