# Planning Gantt — Portail Web Monétique

Vue Gantt du planning défini dans [`equipe-et-planning.md`](equipe-et-planning.md) §3 (phases, répartition par rôle) et des jalons du sujet ([`Projet_BUT2.pdf`](Projet_BUT2.pdf)). Sert de macro-planning pour le dossier de conception technique détaillée (partie I — Macro-planning).

GitHub affiche ce diagramme automatiquement (blocs Mermaid). En local, utilisez une extension d'aperçu Mermaid (VS Code : « Markdown Preview Mermaid Support ») ou [mermaid.live](https://mermaid.live).

```mermaid
gantt
    title Planning — Portail Web Monétique (02/09/2026 → 15/12/2026)
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m
    todayMarker on

    section Phase 0 — Cadrage
    Sujet, périmètre & stack (scope-and-stack.md)     :done, p0a, 2026-09-02, 2026-09-14
    Squelette projet (dépôt, CI, hooks, vitrine)      :done, p0b, 2026-09-02, 2026-09-14
    Choix des rôles par l'équipe                      :active, p0c, 2026-09-08, 2026-09-14

    section Phase 1 — Socle & authentification (Epic 6/7)
    Modèles Prisma + migration initiale (TL)          :p1a, 2026-09-15, 2026-09-28
    Écran de connexion, 3 profils (Dev 1)             :p1b, 2026-09-15, 2026-09-28
    Contrôle d'accès par profil + tests (Dev 2)       :p1c, 2026-09-15, 2026-09-28
    Layouts par rôle admin/po/client (Dev 3)          :p1d, 2026-09-15, 2026-09-28

    section Phase 2 — Cœur métier (Epic 1/2/5)
    Epic 1 — Annonces de trésorerie (Dev 1)           :p2a, 2026-09-29, 2026-10-26
    Epic 2 — Recherche de remise + détail (Dev 2)     :p2b, 2026-09-29, 2026-10-26
    Epic 5 — Exports XLS/CSV/PDF (Dev 3 + TL)         :p2c, 2026-09-29, 2026-10-26

    section Phase 3 — Impayés & stabilisation (Epic 3)
    Epic 3 — Recherche des impayés                    :p3a, 2026-10-27, 2026-11-09
    Correctifs, tests auto, début cahier de tests     :p3b, 2026-10-27, 2026-11-09

    section Phase 4 — Bonus & déploiement (Epic 4)
    Epic 4 — Graphiques (si planning OK)              :p4a, 2026-11-10, 2026-11-23
    Déploiement VPS (Nginx, HTTPS, domaine)           :p4b, 2026-11-10, 2026-11-23
    Cahier de tests & dossier de conception           :p4c, 2026-11-10, 2026-11-23

    section Phase 5 — Finalisation
    Bug bash, relecture code, répétition démo         :p5a, 2026-11-24, 2026-11-29
    PowerPoint bilan + vidéo manuel utilisateur        :p5b, 2026-11-24, 2026-11-29
    Soutenance orale                                   :milestone, m1, 2026-11-30, 0d
    Remise finale des livrables (Google Drive)         :milestone, m2, 2026-12-15, 0d
```

## Lecture rapide

| Phase | Dates         | Durée      | Bloquant pour la suite ?                              |
| ----- | ------------- | ---------- | ----------------------------------------------------- |
| 0     | 02/09 → 14/09 | 2 semaines | Oui — décisions de périmètre/stack déjà actées        |
| 1     | 15/09 → 28/09 | 2 semaines | Oui — auth/droits d'accès requis pour tous les écrans |
| 2     | 29/09 → 26/10 | 4 semaines | Oui — cœur fonctionnel noté (must-have)               |
| 3     | 27/10 → 09/11 | 2 semaines | Non — should-have                                     |
| 4     | 10/11 → 23/11 | 2 semaines | Non — stretch (Epic 4 coupé en premier si retard)     |
| 5     | 24/11 → 30/11 | 1 semaine  | —                                                     |

Si une phase prend du retard, la marge se prend sur la Phase 4 (Epic 4 bonus) en premier, jamais sur les Phases 1–2 (must-have) — voir la règle de priorisation dans [`scope-and-stack.fr.md`](scope-and-stack.fr.md#33-bonus-ajouté-seulement-si-le-temps-le-permet-une-fois-le-socle-indispensablesouhaitable-solide).

## Jalons fixes (imposés par le sujet)

- **30/11/2026** — Soutenance orale + démonstration (13h45–17h45, amphi Blaise Pascal)
- **15/12/2026** — Date limite de remise des livrables (au plus tard, sur le Google Drive de l'équipe)

Détail des livrables et responsables par rôle : [`equipe-et-planning.md`](equipe-et-planning.md#4-livrables--qui-porte-quoi).
