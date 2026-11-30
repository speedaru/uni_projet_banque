import { resolveSeedMode } from '../prisma/seedMode';

describe('Mode du jeu de données (seed)', () => {
  it('crée aussi les comptes de démonstration hors production', () => {
    expect(resolveSeedMode([], undefined, 50)).toEqual({ avecComptes: true });
  });

  it('charge les données sans compte sur une base de production vide', () => {
    expect(resolveSeedMode(['--donnees-seules'], 'production', 0)).toEqual({ avecComptes: false });
  });

  it('refuse le seed complet en production', () => {
    expect(() => resolveSeedMode([], 'production', 0)).toThrow(/jamais.*production/);
  });

  it('refuse d’écraser des remises déjà présentes en production', () => {
    expect(() => resolveSeedMode(['--donnees-seules'], 'production', 1)).toThrow(
      /remises existent déjà/,
    );
  });

  it('refuse une option mal saisie plutôt que de créer les comptes', () => {
    expect(() => resolveSeedMode(['--donnees-seule'], undefined, 0)).toThrow(/Argument inconnu/);
  });
});
