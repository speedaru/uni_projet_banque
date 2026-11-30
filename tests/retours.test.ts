// Retours après démonstration (30/11) : période complète, « Date remise », accès direct à une page
// et répartition réaliste des motifs d'impayés.
import { MOTIF_POIDS, tirerMotif } from '../prisma/motifTirage';
import { MOTIFS_IMPAYES } from '../src/lib/motifs';
import { remisesReport } from '../src/services/export/reports';
import { parseRemiseFilters } from '../src/services/remiseService';
import { parseUnpaidFilters } from '../src/services/unpaidService';
import { createTestApp, loginAs, testRemises, testUnpaid } from './helpers/testApp';

const MESSAGE = 'Indiquez à la fois la date de début et la date de fin.';

describe.each([
  ['remises', parseRemiseFilters],
  ['impayés', parseUnpaidFilters],
])('période de recherche des %s', (_ecran, parse) => {
  test('date de début seule : refus', () => {
    expect(parse({ dateDebut: '2026-06-01' }).errors).toEqual([MESSAGE]);
  });

  test('date de fin seule : refus', () => {
    expect(parse({ dateFin: '2026-06-30' }).errors).toEqual([MESSAGE]);
  });

  test('les deux dates ou aucune : accepté', () => {
    expect(parse({}).errors).toEqual([]);
    expect(parse({ dateDebut: '2026-06-01', dateFin: '2026-06-30' }).errors).toEqual([]);
  });

  test('une date invalide ne signale pas en plus une date manquante', () => {
    expect(parse({ dateDebut: 'demain', dateFin: '2026-06-30' }).errors).toEqual([
      'La date de début est invalide.',
    ]);
  });
});

test('export avec une seule date : refusé', async () => {
  const agent = await loginAs(createTestApp().app, 'po');

  const response = await agent.get('/po/impayes/export?format=csv&dateDebut=2026-06-01');

  expect(response.status).toBe(400);
  expect(response.text).toBe(MESSAGE);
});

describe('colonne « Date remise » des remises', () => {
  test('à l’écran', async () => {
    const response = await (await loginAs(createTestApp().app, 'po')).get('/po/remises');

    expect(response.text).toContain('<th>Date remise</th>');
    expect(response.text).not.toContain('Date traitement');
  });

  test('dans les exports', () => {
    expect(remisesReport({}, []).columns[3]).toEqual({ label: 'Date remise' });
  });
});

describe('accès direct à une page', () => {
  const { app } = createTestApp();

  // 25 lignes de plus de chaque sorte : trois pages de 10 (jeu propre à ce fichier de test)
  beforeAll(() => {
    for (let index = 0; index < 25; index++) {
      const suffix = String(index).padStart(2, '0');
      testRemises.push({ ...testRemises[0], numero: `R0001${suffix}`, date: '2026-05-01' });
      testUnpaid.push({
        ...testUnpaid[0],
        numeroDossier: `D01${suffix}`,
        dateRemise: '2026-05-01',
      });
    }
  });

  // Formulaire « Aller à la page » extrait du HTML
  const formulaire = (html: string) =>
    html.match(/<form method="get" class="pagination-saut">[\s\S]*?<\/form>/)?.[0] ?? '';

  test('remises : champ borné et critères conservés', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/remises?siren=123456789&lignes=10&page=2');
    const form = formulaire(response.text);

    expect(form).toMatch(/<input[^>]*name="page"[^>]*type="number"[^>]*min="1"[^>]*max="3"/);
    expect(form).toContain('<input type="hidden" name="siren" value="123456789" />');
    expect(form).toContain('<input type="hidden" name="lignes" value="10" />');
    // La page courante ne doit pas être envoyée deux fois
    expect(form).not.toContain('type="hidden" name="page"');
  });

  test('impayés : le tri est conservé aussi', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/impayes?tri=montant&ordre=desc&lignes=10');
    const form = formulaire(response.text);

    expect(form).toMatch(/max="3"/);
    expect(form).toContain('<input type="hidden" name="tri" value="montant" />');
    expect(form).toContain('<input type="hidden" name="ordre" value="desc" />');
  });

  test('une seule page : pas de champ', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/remises?numero=R000003');

    expect(formulaire(response.text)).toBe('');
  });
});

describe('répartition des motifs des données fictives', () => {
  // 1000 tirages régulièrement espacés dans [0, 1[
  const tirages = Array.from({ length: 1000 }, (_, i) => tirerMotif((i + 0.5) / 1000));
  const nombre = (code: string) => tirages.filter((tirage) => tirage === code).length;

  test('un poids pour chacun des 8 motifs du backlog, total 100', () => {
    expect(MOTIF_POIDS.map((motif) => motif.code).sort()).toEqual(
      MOTIFS_IMPAYES.map((motif) => motif.code),
    );
    expect(MOTIF_POIDS.reduce((total, motif) => total + motif.poids, 0)).toBe(100);
  });

  test('les tirages respectent les poids', () => {
    for (const { code, poids } of MOTIF_POIDS) {
      expect(nombre(code)).toBe(poids * 10);
    }
  });

  test('provision insuffisante en tête, titulaire décédé en dernier', () => {
    const classement = MOTIFS_IMPAYES.map((motif) => motif.code).sort(
      (a, b) => nombre(b) - nombre(a),
    );

    expect(classement.slice(0, 2)).toEqual(['05', '06']);
    expect(classement.at(-1)).toBe('07');
  });
});
