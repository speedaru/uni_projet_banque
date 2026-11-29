import { MOTIFS_IMPAYES } from '../src/lib/motifs';
import { companySubject, remisesReport } from '../src/services/export/reports';
import { parseUnpaidFilters } from '../src/services/unpaidService';
import { createTestApp, loginAs } from './helpers/testApp';

// Tests ajoutés en corrections après la revue (23/11) : ANO-01, ANO-02, ANO-03.

const dossiersInPage = (html: string) =>
  [...html.matchAll(/<span class="numero-remise">(D\d+)<\/span>/g)].map((match) => match[1]);

describe('Epic 4 US5 : impayes par motif', () => {
  const { app } = createTestApp();

  test('the 8 motifs from the backlog', () => {
    expect(MOTIFS_IMPAYES.map((motif) => motif.code)).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
    ]);
  });

  test('parse motif, unknown code rejected', () => {
    expect(parseUnpaidFilters({ motifCode: '05' }).filters.motifCode).toBe('05');
    expect(parseUnpaidFilters({ motifCode: '99' }).errors).toEqual([
      "Le motif d'impayé est inconnu.",
    ]);
  });

  test('motif filter with the 8 options', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/impayes');

    expect(response.text).toContain('name="motifCode"');
    expect(response.text).toContain('08 — raison non communiquée, contactez la banque du client');
  });

  test('unpaid list for one motif, all companies (PO)', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/impayes?motifCode=02');

    expect(dossiersInPage(response.text)).toEqual(['D0001']);
    expect(response.text).toContain('value="02" selected');
  });

  test('pie chart links to the unpaid list of the period', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/statistiques?periode=plage&dateDebut=2026-05-01&dateFin=2026-08-31');

    expect(response.text).toContain(
      'data-liste-impayes="/po/impayes?dateDebut=2026-05-01&amp;dateFin=2026-08-31"',
    );
  });

  test('motif in the export title', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/impayes/export?format=csv&motifCode=06');

    expect(response.text).toContain('MOTIF 06 : OPÉRATION CONTESTÉE PAR LE DÉBITEUR');
    expect(response.text).toContain('D0004');
    expect(response.text).not.toContain('D0001');
  });
});

describe('Epic 5 US4 : SIREN in title when a single company', () => {
  const { app } = createTestApp();

  test('company when every row has the same SIREN', () => {
    const rows = [
      { siren: '456278556', raisonSociale: 'Dupont SARL' },
      { siren: '456278556', raisonSociale: 'Dupont SARL' },
    ];

    expect(companySubject(undefined, rows, 'de toutes les entreprises')).toBe(
      "de l'entreprise Dupont SARL N° SIREN 456 278 556",
    );
    expect(companySubject(undefined, [...rows, { siren: '1', raisonSociale: 'X' }], 'toutes')).toBe(
      'toutes',
    );
  });

  test('remises title filtered by name only', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/remises/export?format=csv&raisonSociale=dupont');

    expect(response.text).toContain(
      "LISTE DES REMISES DE L'ENTREPRISE DUPONT SARL N° SIREN 456 278 556",
    );
  });

  test('generic title when several companies match', () => {
    const remise = (siren: string, raisonSociale: string) => ({
      numero: `R${siren}`,
      siren,
      raisonSociale,
      dateTraitement: '2026-06-02',
      devise: 'EUR',
      transactionCount: 0,
      totalAmount: 0,
      transactions: [],
    });
    const title = remisesReport({ raisonSociale: 'a' }, [remise('1', 'A'), remise('2', 'B')]).title;

    expect(title).toBe('LISTE DES REMISES DES ENTREPRISES « A »');
  });
});

describe('export de la synthese des impayes par SIREN', () => {
  const { app } = createTestApp();

  test('export button on the PO summary', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/impayes');

    expect(response.text).toContain('action="/po/impayes/synthese/export"');
  });

  test('summary export with title, date and total', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/impayes/synthese/export?format=csv&dateDebut=2026-06-01&dateFin=2026-06-30');

    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.text).toContain('SOMME DES IMPAYÉS PAR N° SIREN DU 01/06/2026 AU 30/06/2026');
    expect(response.text).toMatch(/EXTRAIT DU \d{2}\/\d{2}\/\d{4}/);
    expect(response.text).toContain('552100554;Garage Leroy;2;-295,50');
    expect(response.text).toContain('Total;;3;-415,50');
  });

  test('client refused', async () => {
    const response = await (
      await loginAs(app, 'client')
    ).get('/client/impayes/synthese/export?format=csv');

    expect(response.status).toBe(403);
  });
});
