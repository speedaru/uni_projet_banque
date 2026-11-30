# Revue de fin de phase 3 — impayés (09/11/2026)

Revue de l'Epic 3 avant merge. Iegor (TL), avec Nassim (auteur du code) et Mohamed (testeur du jour).
Le but de cette revue est double : valider la recherche d'impayés et faire le point sur les deux
anomalies d'export restées ouvertes depuis le 26/10.

## État

- `unpaidController.ts` / `unpaidService.ts` / `unpaidRepository` : filtres, tri et cumul par SIREN
  posés, le client reste limité à son SIREN.
- Coloration par tranche de 100 € : fonctionnelle, quatre classes CSS, testée sur les bornes.
- 134 tests au total, verts. ESLint propre.

## Ce qui bloque / ce qui traîne

| Point                                                       | Décision                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| ANO-01 et ANO-02 toujours ouvertes                          | On garde pour la passe du 23/11, on ne merge pas l'export de synthèse avant |
| Le camembert des graphiques ne permet pas encore de filtrer | À faire avec l'Epic 4                                                       |
| `amountBracket` renvoie 3 pour tout ce qui dépasse 300 €    | Assumé (4 tranches maximum, demandé par la spec)                            |
| Le tri par montant utilise la valeur absolue                | Conforme à la spec, commenté dans le service                                |
| Les sommes par SIREN sont en négatif                        | Assumé et signalé au PO                                                     |

## Remarques sans suite

- La table des motifs est bien une table de référence (`lib/motifs.ts`), donc ajouter un motif ne
  demande pas de redéploiement du code. Bien.
- `views/impayes.ejs` a un `scope="col"` partout, RAS côté accessibilité.
- Le MCD avance sur Looping, à jour après chaque epic. Il reste la partie « suppression de compte »
  à écrire dans le dossier.

## Décisions

- Merge de l'Epic 3.
- La passe de corrections du 23/11 prend ANO-01, ANO-02 et ANO-03.
- Le déploiement reste prévu en phase 4 mais l'Epic 4 passe devant : les graphiques sont un plus
  visible à la soutenance.

## Prochaine revue : 23/11, avant remise de l'Epic 4.
