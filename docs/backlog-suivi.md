# Tableau de backlog — état au 29/11/2026

Transposition du tableau GitHub Projects (colonnes « À faire », « En cours », « À relire »,
« Terminé ») à partir du `Backlog du produit.pdf`. Il sert de pièce au dossier de conception : chaque
user story est rattachée à son epic, à un responsable et à son statut réel.

> Convention : une carte = une user story ou une tâche. Les cartes terminées restent dans le
> tableau jusqu'à la remise, pour garder l'historique. Les livrables hors code sont dans la
> colonne « À faire » avec leur porteur.

## Terminé

| ID    | Epic | User story / tâche                                | Porteur        | Sprint |
| ----- | ---- | ------------------------------------------------- | -------------- | ------ |
| TS1   | 6    | Connexion avec un compte PO                       | Mohamed        | S1     |
| TS2   | 6    | Connexion avec un compte client                   | Mohamed        | S1     |
| TS3   | 6    | Connexion avec un compte admin                    | Mohamed        | S1     |
| TS5   | 6    | Bandeau « dernier essai » après 2 échecs          | Mohamed        | S1     |
| TS6   | 6    | Bouton « œil » d'affichage du mot de passe        | Mohamed        | S1     |
| TS4   | 7    | Contrôle d'accès par profil                       | Iegor          | S1     |
| US1-3 | 7    | Filtrage des données par SIREN côté client        | Iegor          | S1     |
| US1   | 1    | Trésorerie client                                 | Mohamed        | S2     |
| US2   | 1    | Trésorerie PO tous comptes                        | Mohamed        | S2     |
| US3   | 1    | Filtres SIREN / raison sociale / date de valeur   | Mohamed        | S2     |
| US4   | 1    | Tri des colonnes                                  | Mohamed        | S2     |
| US5   | 1    | Montants négatifs en rouge                        | Mohamed        | S2     |
| US6   | 1    | Graphique d'évolution de la trésorerie            | Kyaz           | S4     |
| US1   | 2    | Recherche de remises                              | Kyaz           | S2     |
| US2   | 2    | Détail des transactions d'une remise              | Kyaz           | S2     |
| US3   | 2    | Nombre de résultats                               | Kyaz           | S2     |
| US4   | 2    | Filtre par SIREN                                  | Kyaz           | S2     |
| US5   | 2    | Nombre de lignes par page                         | Kyaz           | S2     |
| US6   | 2    | Montant négatif en rouge                          | Kyaz           | S2     |
| US7   | 2    | Recherche par numéro de remise                    | Kyaz           | S2     |
| US1-5 | 5    | Exports XLS, CSV et PDF des tableaux              | Nasser         | S2     |
| US1   | 3    | Recherche des impayés par période                 | Nasser         | S3     |
| US2   | 3    | Tri par montant                                   | Nasser         | S3     |
| US3   | 3    | Somme des impayés par SIREN (PO)                  | Nasser         | S3     |
| US4   | 3    | Couleurs par tranche de 100 €                     | Nasser         | S3     |
| US1   | 4    | Histogramme et courbe                             | Nasser         | S4     |
| US2   | 4    | Comparaison au chiffre d'affaires                 | Nasser         | S4     |
| US3   | 4    | Camembert par motif                               | Nasser         | S4     |
| US4   | 4    | Impression et export PDF des graphiques           | Nasser         | S4     |
| US5   | 4    | Liste des impayés par motif                       | Nasser         | S4     |
| —     | 7    | Création / suppression de comptes clients         | Kyaz           | S1-S2  |
| —     | 3    | Ajout des filtres « motif » et export de synthèse | Nasser         | S4     |
| —     | —    | MCD Looping                                       | Iegor          | S3-S4  |
| —     | —    | Revue de code et corrections                      | Iegor, Mohamed | S5     |
| —     | —    | Cahier de tests et campagne C5                    | Nassim         | S5     |

## Terminé (intégration, 29/11)

| ID    | Tâche                                        | Porteur | Relecteur |
| ----- | -------------------------------------------- | ------- | --------- |
| T-2.1 | Multi-devises (totaux, filtres, seed, tests) | Nasser  | Iegor     |
| T-2.2 | Tests d'intégration des dépôts Prisma        | Nasser  | Iegor     |
| T-2.3 | Découpage de la feuille de style             | Kyaz    | Iegor     |
| T-2.4 | Paragraphe sécurité du dossier               | Iegor   | Nassim    |
| T-1.2 | Procédure et script de comptes de production | Iegor   | Nassim    |
| T-1.1 | Déploiement HTTPS + nom de domaine (30/11)   | Iegor   | à relire  |

## À faire

| Tâche                                              | Porteur | Échéance |
| -------------------------------------------------- | ------- | -------- |
| Dossier de conception technique détaillée          | Iegor   | 12/12    |
| Manuel utilisateur (vidéo)                         | Mohamed | 12/12    |
| PowerPoint de bilan                                | Nassim  | 30/11    |
| Redémarrage complet du serveur à vérifier          | Iegor   | 15/12    |
| Comptes réels de production                        | Iegor   | 15/12    |
| Scénario manuel CT-M-08 (connexion via le domaine) | Nassim  | 15/12    |

## En cours

Rien : le développement est clos, la phase 5 porte sur les livrables.
