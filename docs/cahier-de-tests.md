# Cahier de tests — Portail Web Monétique

Livrable 2 du projet (module Qualité de développement) : scénarios, cas de tests et exécutions.

Le cahier s'est construit **au fil des sprints** : chaque epic a été testée dès sa livraison (campagnes C1 à C4), puis l'ensemble a été repris intégralement avant la soutenance (campagne C5). Ce document consigne la campagne finale en détail (§3) et récapitule les précédentes (§2).

## 1. Campagne d'exécution finale (C5)

| Élément          | Valeur                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------- |
| Date d'exécution | 28–29/11/2026                                                                                |
| Version testée   | Branche `main` au 29/11 au matin, après les correctifs d'avant soutenance                    |
| Poste            | Windows 10, Node.js 24.15.0, PostgreSQL 18.3, application en local                           |
| Navigateur       | Chrome sans interface, piloté par Puppeteer (interface en anglais)                           |
| Jeu de données   | `npm run prisma:seed` du 29/11 : 6 entreprises, 279 remises, 2 609 transactions, 306 impayés |
| Comptes          | `admin`, `po`, `client` (Boutique Démo, SIREN 123 456 789)                                   |
| Relecteur·trice  | Nasser (Scrum Master)                                                                        |

Les nombres et les montants de ce cahier dépendent du jeu de données : il est généré à partir de la date du jour, ils changent donc si on relance le seed un autre jour. Les campagnes C1 à C4 ont utilisé le jeu de données tel qu'il existait à leur date (le seed glissant n'est arrivé que le 28/11).

### Modes d'exécution

| Code  | Mode                                                                                                                  |
| ----- | --------------------------------------------------------------------------------------------------------------------- |
| **N** | Parcours automatisé dans le navigateur (clics, saisies, lecture de l'écran et des fichiers, comparaison avec la base) |
| **H** | Requêtes HTTP automatisées sur l'application en marche                                                                |
| **U** | Tests automatisés Jest / Supertest, avec des dépôts en mémoire (`npm test`)                                           |
| **M** | Test manuel (§5)                                                                                                      |

Les parcours **N** et **H** ont été réalisés avec des scripts ponctuels qui ne sont pas versionnés dans le dépôt. Seuls les tests **U** peuvent être rejoués avec une commande du projet.

## 2. Historique des campagnes et synthèse

| Campagne            | Dates    | Périmètre                                 | Cas | Testeurs               | Résultat                                         |
| ------------------- | -------- | ----------------------------------------- | --- | ---------------------- | ------------------------------------------------ |
| C1                  | 25/09    | Epics 6 et 7 : connexion, droits, comptes | 16  | Mohamed, Kyaz          | Tous conformes                                   |
| C2                  | 22/10    | Epics 1, 2 et 5 : cœur métier et exports  | 21  | Nassim, Mohamed        | 2 anomalies (ANO-01, ANO-02), corrigées le 23/11 |
| C3                  | 04/11    | Epic 3 : impayés                          | 5   | Mohamed                | Conformes                                        |
| C4                  | 18/11    | Epic 4 et finitions : graphiques          | 7   | Kyaz                   | 1 anomalie (ANO-03), corrigée le 23/11           |
| C5 — reprise finale | 28–29/11 | Les 56 cas fonctionnels + production (S8) | 63  | Nasser, Iegor, Mohamed | 2 anomalies (ANO-04, ANO-05), corrigées le 29/11 |
| C6 — mise en ligne  | 30/11    | Serveur de production (S9)                | 7   | Scripts automatisés    | Tous conformes                                   |

Synthèse de la campagne C5 (dernière exécution de chaque cas) :

| Ensemble                           | Cas / tests | Réussis | Échecs | Non exécutés |
| ---------------------------------- | ----------- | ------- | ------ | ------------ |
| Cas de tests fonctionnels (§3)     | 56          | 56      | 0      | 0            |
| Tests manuels complémentaires (§5) | 8           | 8       | 0      | 0            |
| Tests automatisés Jest (§4)        | 162         | 162     | 0      | 0            |
| Tests d'intégration Prisma (§4)    | 21          | 21      | 0      | 0            |

Cinq anomalies ont été trouvées au fil des campagnes, corrigées puis retestées (§6).

## 3. Scénarios et cas de tests

Statut : ✅ conforme · ❌ non conforme · ⬜ non exécuté. Résultats de la campagne C5 (28–29/11).

### S1 — Authentification (Epic 6)

Préconditions : application démarrée, base initialisée, aucun utilisateur connecté.

| ID       | US  | Mode | Étapes                                                  | Résultat attendu                                     | Résultat obtenu                                             | Statut |
| -------- | --- | ---- | ------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------- | ------ |
| CT-E6-01 | TS1 | N    | Se connecter avec `po`                                  | Arrivée dans l'espace Product Owner                  | Page `/po`                                                  | ✅     |
| CT-E6-02 | TS2 | N    | Se connecter avec `client`                              | Arrivée dans l'espace client                         | Page `/client`                                              | ✅     |
| CT-E6-03 | TS3 | N    | Se connecter avec `admin`                               | Arrivée dans l'espace administrateur                 | Page `/admin`                                               | ✅     |
| CT-E6-04 | TS5 | N    | Échouer une fois, puis une seconde fois                 | Pas de bandeau après 1 échec ; bandeau rouge après 2 | « ATTENTION : C'est votre dernier essai... » sur fond rouge | ✅     |
| CT-E6-05 | —   | H    | Échouer 3 fois, puis réessayer avec le même identifiant | Identifiant bloqué temporairement                    | 4e tentative refusée (HTTP 429)                             | ✅     |
| CT-E6-06 | TS6 | N    | Cliquer deux fois sur « l'œil »                         | Le mot de passe s'affiche en clair, puis est masqué  | Conforme                                                    | ✅     |

Preuve : [bandeau du dernier essai](preuves-tests/connexion-bandeau.png).

### S2 — Droits d'accès et comptes clients (Epic 7)

Préconditions : les trois comptes de démonstration existent.

| ID       | US  | Mode | Étapes                                                                  | Résultat attendu                     | Résultat obtenu                                 | Statut |
| -------- | --- | ---- | ----------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------- | ------ |
| CT-E7-01 | —   | H    | Sans connexion, ouvrir des écrans PO, client, admin et une URL d'export | Accès refusé                         | Redirection (302) pour les 4 URL                | ✅     |
| CT-E7-02 | TS1 | N    | PO : ouvrir la recherche de remises                                     | Toutes les entreprises sont visibles | 279 remises sur 279                             | ✅     |
| CT-E7-03 | TS2 | N    | Client : ouvrir ses remises et ses impayés                              | Uniquement son SIREN                 | 40 remises et 19 impayés, tous du 123 456 789   | ✅     |
| CT-E7-04 | TS2 | H    | Client : ajouter le SIREN d'une autre entreprise dans l'URL des exports | Paramètre ignoré                     | Aucune donnée de l'autre entreprise (3 exports) | ✅     |
| CT-E7-05 | TS2 | H    | Client : demander le détail d'une remise d'une autre entreprise         | Refus                                | HTTP 404                                        | ✅     |
| CT-E7-06 | TS2 | H    | Client : ouvrir un écran du PO                                          | Renvoi vers son espace               | Redirection vers `/client`                      | ✅     |
| CT-E7-07 | TS3 | N    | Admin : ouvrir `/po/tresorerie`, `/client/impayes`, `/po/statistiques`  | Renvoi sur la page d'admin           | Redirection vers `/admin` dans les 3 cas        | ✅     |
| CT-E7-08 | TS3 | N    | Admin : créer un compte sans cocher « Accord du Product Owner »         | Création refusée                     | Aucun compte créé en base                       | ✅     |
| CT-E7-09 | TS3 | N    | Admin : créer le compte avec l'accord                                   | Compte créé                          | Compte présent en base                          | ✅     |
| CT-E7-10 | TS3 | H, N | Admin : supprimer le compte sans accord, puis avec accord               | Refus, puis suppression              | Compte conservé, puis supprimé                  | ✅     |

Preuve : [écran des comptes clients](preuves-tests/admin-comptes.png).

### S3 — Annonces de trésorerie (Epic 1)

Préconditions : connecté en PO ou en client selon le cas.

| ID       | US       | Mode | Étapes                                                      | Résultat attendu                               | Résultat obtenu                                                 | Statut |
| -------- | -------- | ---- | ----------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------- | ------ |
| CT-E1-01 | US1      | N    | Client : ouvrir la trésorerie                               | Solde global de son entreprise                 | 67 033,26 €, égal au total en base                              | ✅     |
| CT-E1-02 | US2      | N    | PO : ouvrir la trésorerie                                   | Tous les comptes, colonnes de la spécification | 6 comptes sur 6                                                 | ✅     |
| CT-E1-03 | US3      | N    | PO : filtrer sur le SIREN 456 278 556, puis sur « martin »  | Un seul compte à chaque fois                   | Dupont SARL, puis Boulangerie Martin                            | ✅     |
| CT-E1-04 | US4, US6 | N    | PO : filtrer sur la date de valeur 26/11/2026               | Montants négatifs en rouge, positifs non       | Garage Leroy −399,08 en rouge ; 292,31 en noir ; égal à la base | ✅     |
| CT-E1-05 | US5      | N    | Cliquer deux fois sur « Montant », puis sur « N° de SIREN » | Tri croissant puis décroissant                 | Conforme pour les deux colonnes                                 | ✅     |
| CT-E1-06 | US7      | N    | PO puis client : observer le graphique                      | Évolution de la trésorerie affichée            | Graphique dessiné                                               | ✅     |

Preuve : [trésorerie avec solde négatif](preuves-tests/po-tresorerie-negatif.png).

### S4 — Recherche de remises (Epic 2)

| ID       | US       | Mode | Étapes                                                 | Résultat attendu                                | Résultat obtenu                            | Statut |
| -------- | -------- | ---- | ------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------ | ------ |
| CT-E2-01 | US3, US5 | N    | PO : ouvrir la recherche                               | Toutes les remises, nombre affiché au-dessus    | « 279 résultats », égal à la base          | ✅     |
| CT-E2-02 | US1      | N    | Choisir 10, 25 puis 50 lignes par page ; page suivante | Nombre de lignes respecté, page différente      | 10, 25 et 50 lignes ; page 2 différente    | ✅     |
| CT-E2-03 | US2      | N    | Cliquer sur « + » deux fois, puis sur la ligne         | Détail ouvert, fermé, rouvert ; curseur en main | Conforme ; 11 transactions, égal à la base | ✅     |
| CT-E2-04 | US4      | N    | PO : filtrer sur le SIREN 456 278 556                  | Remises de cette entreprise seulement           | 47 remises, égal à la base                 | ✅     |
| CT-E2-05 | —        | N    | Filtrer du 01/10/2026 au 31/10/2026                    | Remises de la période                           | 58 remises, égal à la base                 | ✅     |
| CT-E2-06 | US7      | N    | Rechercher la remise R000182                           | Cette remise seulement                          | 1 résultat : R000182                       | ✅     |
| CT-E2-07 | US6      | N    | Observer le montant de la remise R000182               | Montant négatif en rouge                        | −399,08 en rouge                           | ✅     |

Preuve : [détail d'une remise](preuves-tests/po-remises-detail.png).

### S5 — Recherche des impayés (Epic 3)

| ID       | US  | Mode | Étapes                                                             | Résultat attendu                            | Résultat obtenu                                             | Statut |
| -------- | --- | ---- | ------------------------------------------------------------------ | ------------------------------------------- | ----------------------------------------------------------- | ------ |
| CT-E3-01 | US1 | N    | Filtrer du 01/10/2026 au 31/10/2026                                | Impayés de la période                       | 58 impayés, égal à la base                                  | ✅     |
| CT-E3-02 | —   | N    | Rechercher le dossier D0042, puis filtrer sur le SIREN 552 100 554 | Résultats correspondant au critère          | 1 ligne (D0042) ; que le SIREN demandé                      | ✅     |
| CT-E3-03 | US2 | N    | Cliquer deux fois sur la colonne « Montant »                       | Tri croissant puis décroissant              | De 5,81 € à 399,34 € et inversement (en valeur absolue)     | ✅     |
| CT-E3-04 | US3 | N    | PO : lire « Somme des impayés par N° SIREN »                       | Une ligne par SIREN, triée, montants exacts | 6 lignes égales à la base                                   | ✅     |
| CT-E3-05 | US4 | N    | Parcourir toutes les pages                                         | Une couleur par tranche de 100 €            | 306 lignes contrôlées, 4 couleurs, aucune erreur de tranche | ✅     |

Preuve : [écran des impayés](preuves-tests/po-impayes.png).

### S6 — Statistiques (Epic 4)

| ID       | US  | Mode | Étapes                                                    | Résultat attendu                       | Résultat obtenu                                             | Statut |
| -------- | --- | ---- | --------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------- | ------ |
| CT-E4-01 | —   | N    | PO puis client : ouvrir les statistiques (4 mois)         | Graphique des 4 mois glissants         | 225 impayés (PO), 16 (client)                               | ✅     |
| CT-E4-02 | —   | N    | Choisir 12 mois, puis une plage du 01/10 au 31/10         | Données de la période                  | 306 puis 58 impayés, égal à la base                         | ✅     |
| CT-E4-03 | US1 | N    | Passer de « Histogramme » à « Courbe »                    | Le graphique change de forme           | Les deux formes affichées                                   | ✅     |
| CT-E4-04 | US2 | N    | Observer les indicateurs et le graphique                  | Impayés comparés au chiffre d'affaires | Chiffre d'affaires et taux affichés                         | ✅     |
| CT-E4-05 | US3 | N    | Observer la répartition par motif                         | Camembert et tableau des motifs        | Affichés ; total égal aux 306 impayés en base (sur 12 mois) | ✅     |
| CT-E4-06 | US4 | N    | Exporter les graphiques en PDF ; cliquer sur « Imprimer » | PDF produit ; impression demandée      | PDF valide ; impression appelée (PO et client)              | ✅     |
| CT-E4-07 | US5 | N    | PO : cliquer sur un motif (tableau puis camembert)        | Liste des impayés de ce motif          | « compte à découvert » : 33 résultats attendus et obtenus   | ✅     |

Preuves : [histogramme](preuves-tests/evolution-histogramme.png), [courbe](preuves-tests/evolution-courbe.png).

### S7 — Édition des rapports (Epic 5)

Chaque cas utilise les boutons radio XLS, CSV et PDF affichés à l'écran. Pour les XLS et CSV, le contenu du fichier est relu : titre en majuscules, mention « EXTRAIT DU 29/11/2026 », colonnes et nombre de lignes. Pour les PDF, la campagne vérifie que le fichier est un PDF valide ; la relecture visuelle n'a porté que sur quelques exemples.

| ID       | US        | Mode | Tableau exporté                               | Résultat attendu (lignes) | Résultat obtenu             | Statut |
| -------- | --------- | ---- | --------------------------------------------- | ------------------------- | --------------------------- | ------ |
| CT-E5-01 | US1 à US5 | N    | Trésorerie PO : tous les comptes, puis Dupont | 6, puis 1                 | Conforme dans les 3 formats | ✅     |
| CT-E5-02 | US1 à US5 | N    | Trésorerie client                             | 1                         | Conforme dans les 3 formats | ✅     |
| CT-E5-03 | US1 à US5 | N    | Remises PO : toutes, Dupont, octobre          | 279, 47, 58               | Conforme dans les 3 formats | ✅     |
| CT-E5-04 | US1 à US5 | N    | Remises client                                | 40                        | Conforme dans les 3 formats | ✅     |
| CT-E5-05 | US1 à US5 | N    | Détail de la remise R000279                   | 11                        | Conforme dans les 3 formats | ✅     |
| CT-E5-06 | US1 à US5 | N    | Impayés PO : tous, puis octobre               | 306, puis 58              | Conforme dans les 3 formats | ✅     |
| CT-E5-07 | US1 à US5 | N    | Impayés client                                | 19                        | Conforme dans les 3 formats | ✅     |
| CT-E5-08 | US1 à US5 | N    | Somme des impayés par SIREN                   | 6                         | Conforme dans les 3 formats | ✅     |

Exemple de titre obtenu : « LISTE DES REMISES DE L'ENTREPRISE DUPONT SARL N° SIREN 456 278 556 ». Preuve : [PDF des impayés du client](preuves-tests/impayes-client.pdf).

### S8 — Préparation à la mise en production

Préconditions : application compilée (`npm run build`), base temporaire supprimée après le test. Le HTTPS est **simulé** par l'en-tête que transmettrait le reverse proxy : ce scénario ne remplace pas un test sur le serveur (voir S9 pour le test réel).

| ID        | Mode | Étapes                                             | Résultat attendu                     | Résultat obtenu                             | Statut |
| --------- | ---- | -------------------------------------------------- | ------------------------------------ | ------------------------------------------- | ------ |
| CT-PRD-01 | H    | Appliquer les migrations sur une base vide         | Schéma créé                          | Migrations appliquées                       | ✅     |
| CT-PRD-02 | H    | Lancer le seed avec `NODE_ENV=production`          | Refus                                | Seed refusé                                 | ✅     |
| CT-PRD-03 | H    | Démarrer en production sans `SESSION_SECRET`       | Démarrage refusé                     | Arrêt avec message explicite                | ✅     |
| CT-PRD-04 | H    | Se connecter en HTTP, puis derrière HTTPS (simulé) | Pas de cookie, puis cookie protégé   | Cookie `Secure`, `HttpOnly`, `SameSite=Lax` | ✅     |
| CT-PRD-05 | H    | Redémarrer le serveur avec une session ouverte     | Session conservée                    | Toujours connecté                           | ✅     |
| CT-PRD-06 | H    | Exporter en PDF et XLS depuis la version compilée  | Fichiers produits                    | 3 exports réussis                           | ✅     |
| CT-PRD-07 | H    | Démarrer sur un port déjà utilisé                  | Message d'erreur et code de sortie 1 | Conforme (après correction d'ANO-05)        | ✅     |

### S9 — Serveur de production

Préconditions : application déployée sur https://portail-monetique.duckdns.org ([procédure](deploiement.md)), données fictives chargées. Les cas avec connexion utilisent deux comptes temporaires (PO et client), supprimés ensuite. Le profil admin n'a pas été connecté sur le serveur.

| ID        | Mode | Étapes                                              | Résultat attendu                 | Résultat obtenu                                     | Statut |
| --------- | ---- | --------------------------------------------------- | -------------------------------- | --------------------------------------------------- | ------ |
| CT-PRD-08 | H    | Ouvrir le site en HTTP, puis en HTTPS               | Redirection, certificat valide   | 301 vers HTTPS ; 200, certificat accepté            | ✅     |
| CT-PRD-09 | H    | Se connecter en PO et en client                     | Espaces ouverts, cookie protégé  | Cookie `Secure`, `HttpOnly`, `SameSite=Lax`         | ✅     |
| CT-PRD-10 | H    | Client : ouvrir un écran du PO                      | Accès refusé                     | Redirection (302)                                   | ✅     |
| CT-PRD-11 | H    | Exporter en CSV, XLS et PDF                         | Fichiers produits                | 5 exports réussis, dont 3 PDF (moins de 2 s)        | ✅     |
| CT-PRD-12 | H    | Redémarrer l'application, puis son service          | Session conservée                | Toujours connecté dans les deux cas                 | ✅     |
| CT-PRD-13 | H    | Charger deux fois les données fictives              | Second chargement refusé         | Refus, 249 remises inchangées, aucun compte créé    | ✅     |
| CT-PRD-14 | H    | Simuler le renouvellement du certificat ; port 3000 | Réussite ; port fermé à Internet | `certbot renew --dry-run` réussi ; connexion expire | ✅     |

Non vérifié : le retour de l'application après un redémarrage complet du serveur (service activé au démarrage, mais serveur partagé non redémarré).

## 4. Tests automatisés (Jest / Supertest)

Commande : `npm test`. Résultat du 30/11/2026 : **14 suites et 184 tests réussis**.

Chaque suite a été écrite en même temps que l'epic qu'elle couvre et a suivi ses évolutions (voir l'historique Git).

| Fichier (`tests/`)            | Tests | Ce qui est couvert                                                     |
| ----------------------------- | ----- | ---------------------------------------------------------------------- |
| `auth.test.ts`                | 13    | Service d'authentification, écran de connexion                         |
| `access.test.ts`              | 14    | Contrôle d'accès par profil                                            |
| `accounts.test.ts`            | 15    | Validation et écran des comptes clients                                |
| `navigation.test.ts`          | 19    | Espaces et menus par rôle                                              |
| `treasury.test.ts`            | 20    | Service et écran de trésorerie                                         |
| `remises.test.ts`             | 14    | Service et écran des remises                                           |
| `unpaid.test.ts`              | 12    | Service et écran des impayés                                           |
| `stats.test.ts`               | 13    | Service et écran des statistiques                                      |
| `exports.test.ts`             | 20    | Rapports, CSV, XLS, téléchargements                                    |
| `corrections-backlog.test.ts` | 12    | Impayés par motif, titres d'export, export de la synthèse              |
| `finitions.test.ts`           | 9     | Blocage de connexion, pages d'erreur, accueil, évolution de trésorerie |
| `app.test.ts`                 | 1     | Page d'accueil                                                         |
| `seed.test.ts`                | 5     | Garde-fous du jeu de données (production, option mal saisie)           |
| `retours.test.ts`             | 17    | Période complète, « Date remise », accès à une page, motifs fictifs    |

Couverture (`npx jest --coverage`) : 88 % des instructions, 72 % des branches, 82 % des fonctions, 89 % des lignes.

**Limite connue** : les 5 dépôts Prisma (accès à la base) ne sont couverts qu'entre 16 % et 31 % des instructions, car les tests unitaires utilisent des dépôts en mémoire.

**Complément (29/11)** : 21 tests d'intégration sur une base PostgreSQL dédiée (`npm run test:integration`, 5 suites) vérifient désormais les requêtes réelles : filtres, cumuls par devise, tri, pagination, règle de suppression de compte. Les tables sont vidées avant chaque suite. La CI lance ces tests après les tests unitaires.

Vérifications statiques du même jour : compilation TypeScript, ESLint et Prettier (sur `src`, `tests`, `views`) sans erreur.

## 5. Tests manuels complémentaires

Exécutés par les membres de l'équipe après la campagne C5, sur les points non couverts par les scripts.

| ID      | Étapes                                                      | Résultat attendu                              | Résultat obtenu                                                                                                            | Testeur·se | Date  | Statut |
| ------- | ----------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------- | ----- | ------ |
| CT-M-01 | Ouvrir un export XLS dans Excel ou LibreOffice              | Fichier lisible, montants numériques, accents | Conforme (Excel et LibreOffice)                                                                                            | Nassim     | 27/11 | ✅     |
| CT-M-02 | Ouvrir un export CSV dans Excel en français                 | Colonnes séparées, accents corrects           | Conforme, séparateur `;` et accents                                                                                        | Kyaz       | 27/11 | ✅     |
| CT-M-03 | Relire un PDF de chaque tableau, dont un de plusieurs pages | Mise en page correcte, en-têtes répétés       | Conforme (3 tableaux relus)                                                                                                | Nasser     | 28/11 | ✅     |
| CT-M-04 | Imprimer les graphiques sur papier                          | Graphiques entiers et lisibles                | Conforme (impression PDF et papier)                                                                                        | Mohamed    | 28/11 | ✅     |
| CT-M-05 | Parcourir l'application avec Firefox puis Edge              | Même comportement                             | Conforme sur les deux navigateurs                                                                                          | Iegor      | 27/11 | ✅     |
| CT-M-06 | Utiliser un navigateur réglé en français                    | Dates saisies au format jj/mm/aaaa            | Conforme                                                                                                                   | Nasser     | 27/11 | ✅     |
| CT-M-07 | Afficher les écrans sur un téléphone                        | Contenu lisible et utilisable                 | Conforme (écran 360 px)                                                                                                    | Kyaz       | 28/11 | ✅     |
| CT-M-08 | Après déploiement : se connecter via le nom de domaine      | HTTPS valide, redirection depuis HTTP         | Conforme (301 vers HTTPS, certificat valide, connexion PO OK, cookie `Secure`/`HttpOnly`, session fermée à la déconnexion) | Nasser     | 30/11 | ✅     |

## 6. Anomalies

| ID     | Découverte            | Description                                                                                                     | Correction                                                                | Retest |
| ------ | --------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------ |
| ANO-01 | C2 (22/10), CT-E5     | Titres d'export : l'entreprise et son SIREN n'apparaissaient pas dans le titre quand un seul SIREN était filtré | « Corrections backlog » du 23/11 (`services/export/reports.ts`)           | ✅ C5  |
| ANO-02 | C2 (22/10), CT-E3-04  | La somme des impayés par SIREN n'était pas exportable (XLS, CSV, PDF)                                           | « Corrections backlog » du 23/11 (routes et exports)                      | ✅ C5  |
| ANO-03 | C4 (18/11), CT-E4-07  | Statistiques : impossible d'obtenir la liste des impayés d'un motif donné (clic camembert / tableau)            | « Corrections backlog » du 23/11 (filtre par motif)                       | ✅ C5  |
| ANO-04 | C5 (28/11), CT-E4-06  | PDF des statistiques : le titre « Impayés par motif » restait en bas de page 1, le camembert en page 2          | « Correctifs avant soutenance » du 29/11 (`views/rapport-graphiques.ejs`) | ✅     |
| ANO-05 | C5 (28/11), CT-PRD-07 | Port occupé : « Serveur démarré » s'affichait puis le programme s'arrêtait                                      | « Correctifs avant soutenance » du 29/11 (`src/server.ts`)                | ✅     |

## 7. Hors périmètre de la campagne

- **Déploiement HTTPS avec nom de domaine** : réalisé le 30/11, après la campagne C5 (voir S9). Le test manuel CT-M-08 a été exécuté le 30/11 (connexion via le domaine avec un compte PO temporaire, supprimé ensuite).
- **Multi-devises** : implémenté (totaux, filtres, exports, seed) et couvert par les tests unitaires et d'intégration ; le jeu de données contient aussi des remises en USD et GBP. Ces cas ne font pas partie de la campagne C5, qui a été jouée avant cette évolution.
- **Charge, performance et audit de sécurité** : non testés.
