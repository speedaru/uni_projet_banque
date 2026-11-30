// Décide ce que le seed a le droit de faire, avant qu'il ne touche à la base.
const DONNEES_SEULES = '--donnees-seules';

export function resolveSeedMode(
  args: string[],
  nodeEnv: string | undefined,
  remiseCount: number,
): { avecComptes: boolean } {
  // Une faute de frappe ne doit pas retomber sur le seed complet, qui crée des comptes
  const unknown = args.find((arg) => arg !== DONNEES_SEULES);
  if (unknown) {
    throw new Error(`Argument inconnu : ${unknown} (seul ${DONNEES_SEULES} est accepté).`);
  }
  const dataOnly = args.includes(DONNEES_SEULES);

  if (nodeEnv === 'production') {
    // Les comptes de démonstration et leurs mots de passe sont publics (README)
    if (!dataOnly) {
      throw new Error(
        'Le seed de démonstration ne doit jamais être exécuté en production (NODE_ENV=production). ' +
          'Pour des données fictives sans aucun compte : npm run demo:donnees.',
      );
    }
    // Le chargement efface remises, transactions et impayés avant de les recréer
    if (remiseCount > 0) {
      throw new Error('Chargement refusé : des remises existent déjà sur la base de production.');
    }
  }

  return { avecComptes: !dataOnly };
}
