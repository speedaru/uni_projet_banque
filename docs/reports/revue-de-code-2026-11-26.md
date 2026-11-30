# Revue de code complète — 26/11/2026

Revue de `main` avant la soutenance, demandée par Nasser en début de phase 5. Code figé au 24/11
(après la PR « Corrections backlog »). Relue en binôme Iegor / Mohamed, puis relecture de Nasser
sur la partie processus et livrables.

> **Suites données (28/11)** : tout ce qui pouvait être corrigé en une passe l'a été (commit
> « Corrections de la revue de code », liste dans [`../todo.md`](../todo.md) §5). Ce qui demande une
> décision, un accès serveur ou un vrai développement est dans [`../todo.md`](../todo.md).
> Ce rapport reste l'état constaté, il n'est pas réécrit au fil des corrections.

## Bilan en une page

| Axe                 | État                                                                 |
| ------------------- | -------------------------------------------------------------------- |
| Fonctionnel         | Les 7 epics sont livrés, y compris les US optionnelles               |
| Architecture        | Respectée : routes → contrôleurs → services → Prisma                 |
| Tests               | 158 tests / 12 suites, verts — mais aucune requête SQL réelle testée |
| Qualité (lint / CI) | Propre                                                               |
| Planning            | Phases 1 à 4 tenues, 2 semaines de retard sur la clôture             |
| Production          | Pas prêt : déploiement absent, session non durcie                    |
| Livrables hors code | 0 sur 5 commencés                                                    |
| Participation       | Les 5 membres ont contribué, l'historique Git le montre              |

Le produit est fini et de bonne qualité. Le risque n'est plus dans le code, il est dans les
livrables et la mise en ligne : c'est là que doivent passer les 4 jours qui restent et la marge
jusqu'au 15/12.

## Ce qui a été lancé

`npx tsc --noEmit` (après `npx prisma generate`), `npx eslint .`, `npx prettier --check .`,
`npx jest`, `npx jest --coverage`. Résultats : 158 tests verts, 0 erreur de lint, couverture
correcte sur les contrôleurs et services mais **15 à 31 % sur les dépôts Prisma**.

Relecture manuelle de `src/`, des vues, des scripts de `public/js/`, du schéma et du seed.

## Couverture du backlog

| Epic                 | US                          | État |
| -------------------- | --------------------------- | ---- |
| 1 — Trésorerie       | US1 à US7                   | OK   |
| 2 — Remises          | US1 à US7                   | OK   |
| 3 — Impayés          | US1 à US3 + US4 (tranches)  | OK   |
| 4 — Statistiques     | US1 à US5                   | OK   |
| 5 — Rapports         | US1 à US5                   | OK   |
| 6 — Authentification | TS1 à TS3, TS5, TS6 (l'œil) | OK   |
| 7 — Droits           | TS1 à TS4                   | OK   |

## Ce qui est bien

- Le contrôle d'accès est impossible à contourner : le SIREN du client est réécrit depuis la
  session dans les 4 contrôleurs métier.
- L'injection de dépendances de `createApp({ users, treasury, … })` permet de tester sans base ni
  navigateur. C'est aussi ce qui rend les tests rapides.
- Les `$queryRaw` passent par `Prisma.sql` / `Prisma.join`, pas de concaténation à la main.
- Les commentaires expliquent le pourquoi et citent souvent l'US. C'était la demande pour le
  livrable « code commenté ».
- Bon usage de `textContent`, `aria-label`, `role="alert"` et `aria-expanded`.
- Les montants négatifs sont rouges à l'écran **et** dans les exports, ce n'était pas demandé mais
  c'est cohérent. À montrer au PO.

## Bloquant pour la mise en production

### 1. Session pas prête pour la prod — `src/app.ts`

Le store est le `MemoryStore` par défaut : tout le monde saute à chaque `pm2 restart`. Le cookie
n'est pas `secure`, `trust proxy` n'est pas réglé, et `SESSION_SECRET` retombe sur `'change-me'`
si la variable manque. À corriger avec `connect-pg-simple`, `secure` en production, `trust proxy`,
et un démarrage qui échoue sans secret.

### 2. Seed figé — `prisma/seed.ts`

La plage est codée en dur sur l'été. Le jour de la démo, les 4 mois glissants vont afficher deux
mois vides. Il faut générer les 5 derniers mois à partir de la date du jour.

### 3. Rien côté déploiement

Pas de `ecosystem.config.js`, pas de Nginx, pas de procédure, pas de domaine. C'est le livrable
n°1 du sujet et le plus long à rattraper (DNS, certificat, pare-feu).

### 4. Comptes de production

`admin/admin123` et compagnie sont parfaits en local mais le seed ne doit pas tourner sur le VPS.
Il reste à décider qui crée les comptes réels et comment. Le minimum de 8 caractères de
`accountService.ts` empêche de réutiliser les mots de passe de démo.

## Constats de qualité

1. **Deux définitions de l'impayé** — la recherche se base sur la table `Impaye`, les stats sur le
   signe du montant. Invisible aujourd'hui (le seed est cohérent) mais ça divergera. On garde la
   table `Impaye`, à appliquer aux stats et à écrire comme règle de gestion.
2. **Dépôts Prisma non testés** — 15 à 31 % de couverture, aucune requête SQL réelle vérifiée alors
   que les 3 requêtes les plus dures sont des `$queryRaw`. Soit de l'intégration sur base de test,
   soit au minimum des scénarios manuels explicites dans le cahier.
3. **Cumul par devise** — `prismaTreasuryRepository` groupe par devise mais `sumTreasury` mélange
   tout et l'affichage force « EUR ». Le jeu de données est mono-devise, donc invisible. Décider.
4. **Code mort** — la boucle « écrans pas encore développés » de `routes/roles.ts` et
   `views/a-venir.ejs` ne sont plus atteignables. À supprimer.
5. **Couverture faussée** — `collectCoverageFrom` inclut `src/generated/`. Exclure.
6. **`style.css` monolithique** — 1 675 lignes, à découper avant que trois personnes n'y touchent
   en même temps. Tâche d'intégration, pas de risque fonctionnel.
7. **CSRF** — pas de jeton. `sameSite: 'lax'` couvre nos POST, on documente, on n'ajoute pas.
8. **Suppression de compte** — on supprime l'utilisateur et on garde l'entreprise, ses remises et
   ses transactions. C'est sûrement voulu, mais ce n'est écrit nulle part.
9. `treasuryController.ts` et `statsController.ts` construisent leur URL différemment, à unifier.
10. `statistiques.js` concatène encore une partie de la ligne en HTML. Pas de risque, à uniformiser.
11. README « Node LTS 20+ » alors que la CI est en Node 24. Corriger le README et ajouter `engines`.
12. `prettier --check` casse sous Windows à cause des CRLF. `.gitattributes` + `endOfLine: auto`.
13. Un premier clone sans `npx prisma generate` sort 19 erreurs TypeScript. Ligne de dépannage
    dans le README.

## Planning et livrables

Nous sommes en phase 5. Le développement a tenu le plan jusqu'à la phase 4 incluse. En revanche
**aucun livrable hors code n'est commencé** : appli HTTPS, dossier de conception, cahier de tests,
PowerPoint, vidéo. Le code commenté, lui, est fait.

Proposition pour la fin :

| Quand         | Contenu                                                         |
| ------------- | --------------------------------------------------------------- |
| 27–29/11      | Corrections de cette revue, cahier de tests exécuté, répétition |
| 30/11 → 06/12 | Déploiement VPS : DNS, certificat, Nginx, PM2, procédure écrite |
| 01/12 → 12/12 | Dossier de conception et vidéo du manuel                        |
| 13/12 → 15/12 | Marge et dépôt des livrables                                    |

La soutenance se fait en local. Le déploiement et les écrits se terminent dans la marge, à
condition de s'y mettre dès maintenant.

## Qui fait quoi

- **Iegor** : durcir la session, déployer, trancher impayé/devise, débloquer les environnements
  (Node 24, `.gitattributes`, `prisma generate`), relire les PR.
- **Nassim** : tests d'intégration des dépôts, seed relatif à la date du jour, nettoyage code mort
  et couverture.
- **Nasser** : planning à jour, tableau de backlog, cahier de tests, squelette du PowerPoint.
- **Kyaz** : découpage du CSS, scénarios manuels des Epics 1 et 2, points de cohérence 9 et 10.
- **Mohamed** : scénarios manuels des Epics 3, 4, 5 et 7 (cas négatifs), vérification réelle des
  exports, script de la vidéo.
- **Tout le monde** : une branche + une PR par tâche, relue par quelqu'un d'autre.

## 5 actions immédiates

1. Seed relatif à la date du jour — Nassim
2. Durcir la session — Iegor
3. Lancer le cahier de tests et la reprise complète — Nasser
4. Débloquer les environnements — Iegor
5. Démarrer le déploiement (DNS + certificat) — Iegor

---

_Revue du 26/11/2026 sur l'état de `main` au 24/11._
