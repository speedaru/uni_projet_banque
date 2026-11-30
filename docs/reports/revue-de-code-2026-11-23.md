# Revue de fin de phase 4 — graphiques et corrections (23/11/2026)

Revue de l'Epic 4 et de la PR « Corrections backlog ». Mohamed (testeur) et Iegor (TL), avec Kyaz
sur la partie front. Nassim est passé sur les tests et la relecture.

## Ce qui est livré

- Graphiques statistiques : histogramme / courbe, camembert par motif, comparaison au chiffre
  d'affaires, export PDF et impression (Epic 4, US1 à US5).
- Les trois anomalies d'export / motif sont corrigées : titre avec entreprise et SIREN (ANO-01),
  export de la synthèse par SIREN (ANO-02), liste des impayés d'un motif depuis le camembert (ANO-03).
- Tests de non-régression sur les trois corrections (`tests/corrections-backlog.test.ts`).

## Anomalies trouvées ce jour

| ID     | Cas          | Description                                                       | Correction               |
| ------ | ------------ | ----------------------------------------------------------------- | ------------------------ |
| ANO-04 | 18/11, CT-E4 | PDF statistiques : le titre du camembert reste en bas de page 1   | En cours, passe du 29/11 |
| ANO-05 | 18/11, PRD   | Port occupé : « Serveur démarré » s'affiche puis le process meurt | En cours, passe du 29/11 |

Elles ne bloquent pas le merge de l'Epic 4, mais il faut les fermer avant la soutenance.

## Revue de code

- `public/js/statistiques.js` : le libellé est inséré en `textContent`, le reste de la ligne est
  encore concaténé en HTML. Pas de donnée utilisateur dedans, on uniformise quand même.
- `routes/business.ts` et les contrôleurs : le `req.baseUrl + req.path` est utilisé à deux endroits
  au lieu d'un, à harmoniser.
- `views/rapport-graphiques.ejs` : le `page-break` du camembert est mal placé. C'est ANO-04.
- Pas de jeton CSRF sur les 4 formulaires POST. Le cookie `sameSite: lax` couvre le risque, on
  documentera au lieu d'ajouter un mécanisme (décidé en revue).

## Décisions

- Merge de l'Epic 4 et des corrections.
- Phase 5 : bug bash, revue complète du 26/11, cahier de tests.
- Le déploiement glisse après la soutenance, faute de temps sur les livrables.

## Reste avant la soutenance

- [ ] Fermer ANO-04 et ANO-05
- [ ] Repasser les 3 formats d'export sur toutes les combinaisons
- [ ] Cahier de tests complet et exécuté
