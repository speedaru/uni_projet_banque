# Planning Gantt — Portail Web Monétique

Frise du projet : le **planning prévu** au cadrage ([`equipe-et-planning.md`](equipe-et-planning.md) §3) comparé au **déroulement réel**, avec les jalons du sujet ([`Projet_BUT2.pdf`](Projet_BUT2.pdf)). Sert de macro-planning pour le dossier de conception technique détaillée (partie I — Macro-planning) et pour la soutenance.

Version image (pour les diapositives) : [`planning-gantt.png`](planning-gantt.png). Elle est à régénérer si le diagramme ci-dessous change.

GitHub affiche ce diagramme automatiquement (bloc Mermaid). En local, utilisez une extension d'aperçu Mermaid (VS Code : « Markdown Preview Mermaid Support ») ou [mermaid.live](https://mermaid.live).

```mermaid
gantt
    title Portail Web Monétique — prévu et réalisé (02/09 → 15/12/2026)
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m
    todayMarker off

    section Prévu
    Phase 0 - Cadrage                          :p0, 2026-09-02, 2026-09-15
    Phase 1 - Authentification (Epic 6 et 7)   :p1, 2026-09-15, 2026-09-29
    Phase 2 - Cœur métier (Epic 1, 2 et 5)     :p2, 2026-09-29, 2026-10-27
    Phase 3 - Impayés (Epic 3)                 :p3, 2026-10-27, 2026-11-10
    Phase 4 - Graphiques et déploiement        :p4, 2026-11-10, 2026-11-24
    Phase 5 - Finalisation                     :p5, 2026-11-24, 2026-11-30

    section Réalisé
    Cadrage et initialisation du dépôt         :done, r0, 2026-09-03, 2026-09-09
    Epic 6 et 7 - Connexion et droits          :done, r1, 2026-09-16, 2026-09-26
    Epic 1, 2 et 5 - Trésorerie, remises, exports :done, r2, 2026-09-30, 2026-10-25
    Epic 3 - Impayés                           :done, r3, 2026-10-28, 2026-11-08
    Epic 4 et finitions - Graphiques           :done, r4, 2026-11-11, 2026-11-22
    MCD (Looping)                              :done, r5, 2026-11-02, 2026-11-05
    Revue de code, corrections et docs         :done, r6, 2026-11-23, 2026-11-28
    Cahier de tests et correctifs              :done, r7, 2026-11-27, 2026-11-29

    section Reste à faire
    Support de soutenance et répétition démo   :active, f1, 2026-11-29, 2026-11-30
    Déploiement HTTPS avec nom de domaine      :f2, 2026-12-01, 2026-12-15
    Dossier de conception technique            :f3, 2026-12-01, 2026-12-15
    Vidéo du manuel utilisateur                :f4, 2026-12-01, 2026-12-15

    section Jalons
    Soutenance et démonstration                :milestone, crit, m1, 2026-11-30, 0d
    Remise des livrables                       :milestone, crit, m2, 2026-12-15, 0d
```

## Prévu et réalisé

| Lot                                          | Prévu         | Réalisé              | Source de la date          |
| -------------------------------------------- | ------------- | -------------------- | -------------------------- |
| Cadrage, initialisation du dépôt             | 02/09 → 14/09 | 03/09 → 09/09        | Commits Git                |
| Epic 6 et 7 — connexion, droits              | 15/09 → 28/09 | 16/09 → 26/09        | Commits Git                |
| Epic 1, 2 et 5 — cœur métier                 | 29/09 → 26/10 | 30/09 → 25/10        | Commits Git                |
| Epic 3 — impayés                             | 27/10 → 09/11 | 28/10 → 08/11        | Commits Git                |
| Epic 4 — graphiques et finitions             | 10/11 → 23/11 | 11/11 → 22/11        | Commits Git                |
| MCD (Looping)                                | —             | 02/11 → 05/11        | Dates des fichiers `.loo`  |
| Revue de code, corrections, TODO, MCD        | —             | 23/11 → 28/11        | Commits Git, revue de code |
| Cahier de tests, correctifs avant soutenance | —             | 27/11 → 29/11        | Commits Git, cahier        |
| Déploiement HTTPS                            | 10/11 → 23/11 | 30/11 (en retard)    | Certificat, serveur        |
| Dossier de conception                        | 10/11 → 23/11 | **Pas encore fait**  | —                          |
| Vidéo du manuel utilisateur                  | Phase 5       | **Pas encore faite** | —                          |

Les dates « réalisé » sont des dates de commit : elles indiquent quand le travail a été enregistré, pas le temps qu'il a pris. Les périodes de « Reste à faire » sont des échéances (au plus tard le 15/12), pas un découpage décidé par l'équipe.

## Lecture rapide

- **Dans les temps, avec de petits décalages** : chaque phase a démarré 1 à 3 jours après la date prévue et s'est terminée 1 à 2 jours avant ou après la fin prévue, absorbés dans la phase suivante. Les 7 epics restent livrés dans leur fenêtre.
- **En retard** : le déploiement HTTPS (fait le 30/11) et les livrables écrits (dossier de conception, vidéo), repoussés dans la marge entre la soutenance et le 15/12.

## Revues de fin de sprint

Le modèle de dossier de conception demande leurs dates.

| Date  | Sprint / phase             | Présents      | Décisions principales                                                                              |
| ----- | -------------------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| 12/09 | Phase 0 — cadrage          | Les 5 membres | Rôles répartis, environnement de chacun vérifié, démarrage phase 1                                 |
| 28/09 | Phase 1 — authentification | Les 5 membres | [Revue](reports/revue-de-code-2026-09-28.md) : Epics 6 et 7 mergés, contrôle d'accès validé        |
| 26/10 | Phase 2 — cœur métier      | Les 5 membres | [Revue](reports/revue-de-code-2026-10-26.md) : Epics 1, 2 et 5 livrés, ANO-01 et ANO-02 ouvertes   |
| 09/11 | Phase 3 — impayés          | Les 5 membres | [Revue](reports/revue-de-code-2026-11-09.md) : Epic 3 livré, corrections d'export repoussées       |
| 23/11 | Phase 4 — graphiques       | Les 5 membres | [Revue](reports/revue-de-code-2026-11-23.md) : Epic 4 mergé, ANO-01 à ANO-03 corrigées             |
| 26/11 | Phase 5 — finalisation     | Les 5 membres | [Revue de code complète](reports/revue-de-code-2026-11-26.md), bug bash, répartition des livrables |

## Jalons fixes (imposés par le sujet)

- **30/11/2026** — Soutenance orale + démonstration (13h45–17h45, amphi Blaise Pascal)
- **15/12/2026** — Date limite de remise des livrables (au plus tard, sur le Google Drive de l'équipe)

Détail des livrables et responsables par rôle : [`equipe-et-planning.md`](equipe-et-planning.md#4-livrables--qui-porte-quoi).
