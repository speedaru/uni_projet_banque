# Revue de code — fin de phase 1 (28/09/2026)

Revue de la branche `main` au commit `6ab0f1a`, en clôture de la phase 1 (Epics 6 et 7).
Relue par Iegor (TL) avec Nassim (SM), en présence de Mohamed, Kyaz et Nasser.

## Ce qui a été regardé

- `src/middlewares/requireRole.ts`, `src/app.ts`, `src/controllers/authController.ts`,
  `src/services/authService.ts`, `src/services/loginThrottle.ts`
- les vues `connexion.ejs`, `admin/*`, les layouts par rôle
- `tests/auth.test.ts`, `tests/access.test.ts`, `tests/accounts.test.ts`, `tests/navigation.test.ts`

Commandes passées : `npx tsc --noEmit`, `npx eslint .`, `npx jest`. Tout est vert (54 tests à ce
stade). La CI passe sur la PR #1.

## Verdict

Les deux epics sont livrés et le contrôle d'accès tient : le SIREN du client est réimposé depuis la
session dans chaque contrôleur, donc taper un autre SIREN dans l'URL ne donne rien. Les 4 profils de
test (anonyme, admin, PO, client) sont couverts.

## Points relevés

| #    | Fichier                             | Constat                                                                        | Suite                                                |
| ---- | ----------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------- |
| R1-1 | `src/services/loginThrottle.ts`     | Le compteur n'est pas remis à zéro après une connexion réussie                 | Corrigé avant merge (test ajouté)                    |
| R1-2 | `src/controllers/authController.ts` | Le mot de passe est réaffiché dans le formulaire après une erreur              | Corrigé : champ vidé, seul le login revient          |
| R1-3 | `views/connexion.ejs`               | Pas de `autocomplete` sur les champs, le gestionnaire de mots de passe s'agace | Corrigé (`username` / `current-password`)            |
| R1-4 | `src/middlewares/requireRole.ts`    | Un admin sur une URL PO est renvoyé vers `/admin` mais sans message            | Accepté tel quel pour l'instant, à revoir en phase 2 |
| R1-5 | `tests/access.test.ts`              | Seulement 2 URL PO testées, les exports ne le sont pas                         | Complété (4 URL PO + 2 client)                       |
| R1-6 | `src/app.ts`                        | `x-powered-by` encore présent                                                  | Corrigé                                              |
| R1-7 | `prisma/schema.prisma`              | `Utilisateur.role` est une `String`, aucune contrainte                         | Accepté (rôle validé côté service), à documenter     |
| R1-8 | `.github/workflows/ci.yml`          | `npm ci` échoue en Node 20/22 à cause du lockfile npm 11                       | CI passée en Node 24, README à corriger en phase 2   |

## Décisions

- On ne passe pas par une page 403 : redirection vers l'accueil de son propre espace, plus simple
  et suffisant pour le besoin.
- Le blocage d'identifiant est validé (3 échecs → 5 minutes). Il devra être expliqué dans la partie
  sécurité du dossier de conception.
- Rien de bloquant donc merge de la PR #1. Le reste part dans le backlog de la phase 2.

## À faire avant la prochaine revue

- [ ] Mohamed : vues client (pas encore commencées)
- [ ] Kyaz : uniformiser l'échappement dans les vues admin
- [ ] Nasser : premier jet du schéma Prisma des remises et impayés

_Revue faite le 28/09 en fin d'après-midi, merge dans la soirée._
