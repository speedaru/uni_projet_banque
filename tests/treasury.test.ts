import { formatAmount, formatIsoDate } from '../src/lib/format';
import {
  parseTreasuryFilters,
  parseTreasurySort,
  sortTreasuryRows,
  sumTreasury,
} from '../src/services/treasuryService';
import { createTestApp, loginAs } from './helpers/testApp';

const rows = [
  { siren: '552100554', raisonSociale: 'B', transactionCount: 2, devise: 'EUR', totalAmount: -220 },
  {
    siren: '123456789',
    raisonSociale: 'A',
    transactionCount: 3,
    devise: 'EUR',
    totalAmount: 170.5,
  },
  { siren: '456278556', raisonSociale: 'C', transactionCount: 2, devise: 'EUR', totalAmount: 945 },
];

// récupère les SIREN affichés, dans l ordre
const sirensInPage = (html: string) =>
  [...html.matchAll(/<td>(\d{9})<\/td>/g)].map((match) => match[1]);

describe('treasuryService', () => {
  test('SIREN avec espaces accepté', () => {
    expect(parseTreasuryFilters({ siren: '456 278 556' }).filters.siren).toBe('456278556');
  });

  test('SIREN et date invalides', () => {
    const { errors } = parseTreasuryFilters({ siren: '12345', dateValeur: '02/06/2026' });

    expect(errors).toHaveLength(2);
  });

  test('critères vides = pas de filtre', () => {
    expect(parseTreasuryFilters({ siren: '', raisonSociale: ' ', dateValeur: '' })).toEqual({
      filters: {},
      errors: [],
    });
  });

  test('tri par SIREN par défaut', () => {
    const sorted = sortTreasuryRows(rows, parseTreasurySort({}));

    expect(sorted.map((row) => row.siren)).toEqual(['123456789', '456278556', '552100554']);
  });

  test('tri par montant décroissant', () => {
    const sorted = sortTreasuryRows(rows, parseTreasurySort({ tri: 'montant', ordre: 'desc' }));

    expect(sorted.map((row) => row.totalAmount)).toEqual([945, 170.5, -220]);
  });

  test('somme des montants', () => {
    expect(sumTreasury(rows)).toEqual([{ devise: 'EUR', transactionCount: 7, totalAmount: 895.5 }]);
  });

  test('somme séparée par devise', () => {
    const multi = [
      ...rows,
      {
        siren: '456278556',
        raisonSociale: 'C',
        transactionCount: 1,
        devise: 'USD',
        totalAmount: 12,
      },
    ];

    expect(sumTreasury(multi)).toEqual([
      { devise: 'EUR', transactionCount: 7, totalAmount: 895.5 },
      { devise: 'USD', transactionCount: 1, totalAmount: 12 },
    ]);
  });

  test('formats français', () => {
    expect(formatAmount(-1234.5).replace(/\s/g, ' ')).toBe('-1 234,50');
    expect(formatIsoDate('2026-06-02')).toBe('02/06/2026');
  });
});

describe('écran annonces de trésorerie', () => {
  const { app } = createTestApp();

  test('le PO voit tous les comptes', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie');

    expect(response.status).toBe(200);
    expect(sirensInPage(response.text)).toEqual(['123456789', '456278556', '552100554']);
    expect(response.text).toContain('3 comptes');
    expect(response.text).toContain('Solde global');
  });

  test('filtre SIREN', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?siren=456278556');

    expect(sirensInPage(response.text)).toEqual(['456278556']);
  });

  test('filtre raison sociale partiel', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?raisonSociale=garage');

    expect(sirensInPage(response.text)).toEqual(['552100554']);
  });

  test('filtre date de valeur', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?dateValeur=2026-06-02');

    expect(sirensInPage(response.text)).toEqual(['123456789', '552100554']);
    expect(response.text).toContain('Annonces du 02/06/2026');
  });

  test('solde négatif en rouge', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?siren=552100554');

    expect(response.text).toMatch(/class="nombre negatif">-220,00/);
  });

  test('tri par montant décroissant', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?tri=montant&ordre=desc');

    expect(sirensInPage(response.text)).toEqual(['456278556', '123456789', '552100554']);
  });

  test('filtre devise', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?devise=USD');

    expect(sirensInPage(response.text)).toEqual(['456278556']);
  });

  test('devise inconnue = message d erreur', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?devise=XXX');

    expect(response.text).toContain('devise est inconnue');
  });

  test('SIREN invalide = message d erreur', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?siren=abc');

    expect(response.text).toContain('9 chiffres');
    expect(sirensInPage(response.text)).toEqual([]);
  });

  test('le client ne voit que son entreprise', async () => {
    const response = await (await loginAs(app, 'client')).get('/client/tresorerie');

    expect(sirensInPage(response.text)).toEqual(['123456789']);
    expect(response.text).toContain('Boutique Démo');
  });

  test('client bloqué même en changeant le SIREN dans l URL', async () => {
    const response = await (
      await loginAs(app, 'client')
    ).get('/client/tresorerie?siren=552100554&raisonSociale=Garage');

    expect(sirensInPage(response.text)).toEqual(['123456789']);
    expect(response.text).not.toContain('Garage Leroy');
  });

  test('admin sans accès', async () => {
    const response = await (await loginAs(app, 'admin')).get('/po/tresorerie');

    expect(response.headers.location).toBe('/admin');
  });
});
