// Répartition des motifs dans les données fictives, proche de ce qu'on observe pour des paiements
// par carte : la provision insuffisante et les contestations dominent, le décès reste exceptionnel.
// Les poids sont des pourcentages ; les libellés restent ceux du backlog (src/lib/motifs.ts).
export const MOTIF_POIDS = [
  { code: '05', poids: 35 }, // provision insuffisante
  { code: '06', poids: 22 }, // opération contestée par le débiteur
  { code: '01', poids: 15 }, // fraude à la carte
  { code: '02', poids: 12 }, // compte à découvert
  { code: '04', poids: 7 }, // compte bloqué
  { code: '08', poids: 5 }, // raison non communiquée
  { code: '03', poids: 3 }, // compte clôturé
  { code: '07', poids: 1 }, // titulaire décédé
];

// Choisit un code motif à partir d'un nombre aléatoire dans [0, 1[, en respectant les poids
export function tirerMotif(alea: number): string {
  let reste = alea * 100;
  for (const { code, poids } of MOTIF_POIDS) {
    reste -= poids;
    if (reste < 0) {
      return code;
    }
  }
  return MOTIF_POIDS[0].code;
}
