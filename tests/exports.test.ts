import ExcelJS from 'exceljs';
import type { Response } from 'supertest';

import { toCsv } from '../src/services/export/csvExport';
import {
  extractionLabel,
  formatSiren,
  parseExportFormat,
  Report,
  reportTitle,
} from '../src/services/export/report';
import { remisesReport, treasuryReport } from '../src/services/export/reports';
import { toXlsx } from '../src/services/export/xlsxExport';
import { createTestApp, loginAs } from './helpers/testApp';

const report: Report = {
  fileName: 'test',
  title: 'LISTE DES REMISES',
  extractedAt: 'EXTRAIT DU 07/10/2022',
  columns: [{ label: 'Raison sociale' }, { label: 'Montant', type: 'amount' }],
  rows: [
    ['Fleurs & Co', 1234.5],
    ['Dupont; "SARL"', -45],
  ],
  totals: [['Total', 1189.5]],
};

// Supertest renvoie un flux pour les fichiers binaires, on le recolle en Buffer
const binary = (res: Response, callback: (error: Error | null, body: Buffer) => void) => {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
};

describe('rapports', () => {
  test('titre en majuscules, accents conservés (US4)', () => {
    expect(reportTitle("Liste des remises de l'entreprise Dupont")).toBe(
      "LISTE DES REMISES DE L'ENTREPRISE DUPONT",
    );
    expect(reportTitle('Détail')).toBe('DÉTAIL');
  });

  test('date extraction au format spec (US5)', () => {
    expect(extractionLabel(new Date('2022-10-07T10:00:00Z'))).toBe('EXTRAIT DU 07/10/2022');
  });

  test('SIREN par groupes de 3', () => {
    expect(formatSiren('456278556')).toBe('456 278 556');
  });

  test('only xls/csv/pdf', () => {
    expect(parseExportFormat('pdf')).toBe('pdf');
    expect(parseExportFormat('exe')).toBeUndefined();
  });

  test('title for treasury export (company + date)', () => {
    const title = treasuryReport({ siren: '456278556', dateValeur: '2026-06-02' }, [
      {
        siren: '456278556',
        raisonSociale: 'Dupont SARL',
        transactionCount: 2,
        devise: 'EUR',
        totalAmount: 10,
      },
    ]).title;

    expect(title).toBe(
      "ANNONCES DE TRÉSORERIE DE L'ENTREPRISE DUPONT SARL N° SIREN 456 278 556 DU 02/06/2026",
    );
  });

  test('treasury totals are split per currency', () => {
    const rows = [
      {
        siren: '456278556',
        raisonSociale: 'Dupont SARL',
        transactionCount: 1,
        devise: 'EUR',
        totalAmount: 10,
      },
      {
        siren: '456278556',
        raisonSociale: 'Dupont SARL',
        transactionCount: 2,
        devise: 'USD',
        totalAmount: 30,
      },
    ];

    expect(treasuryReport({}, rows).totals).toEqual([
      ['Total', '', 1, 'EUR', 10],
      ['Total', '', 2, 'USD', 30],
    ]);
  });

  test('title for remises export over a period', () => {
    const title = remisesReport({ dateDebut: '2026-06-01', dateFin: '2026-06-30' }, []).title;

    expect(title).toBe('LISTE DES REMISES DE TOUTES LES ENTREPRISES DU 01/06/2026 AU 30/06/2026');
  });
});

describe('CSV', () => {
  const csv = toCsv(report).toString('utf8');

  test('BOM utf-8 for Excel', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
  });

  test('title, date, table', () => {
    const lines = csv.slice(1).split('\r\n');

    expect(lines[0]).toBe('LISTE DES REMISES');
    expect(lines[1]).toBe('EXTRAIT DU 07/10/2022');
    expect(lines[3]).toBe('Raison sociale;Montant');
    expect(lines[4]).toBe('Fleurs & Co;1234,50');
  });

  test('escape separators and quotes', () => {
    expect(csv).toContain('"Dupont; ""SARL""";-45,00');
  });

  test('total line', () => {
    expect(csv).toContain('Total;1189,50');
  });
});

describe('XLS', () => {
  test('excel workbook with title, date and numeric amounts', async () => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load((await toXlsx(report)) as unknown as ExcelJS.Buffer);
    const sheet = workbook.getWorksheet('Rapport')!;

    expect(sheet.getCell('A1').value).toBe('LISTE DES REMISES');
    expect(sheet.getCell('A2').value).toBe('EXTRAIT DU 07/10/2022');
    expect(sheet.getCell('A4').value).toBe('Raison sociale');
    expect(sheet.getCell('B5').value).toBe(1234.5);
    expect(sheet.getCell('B5').numFmt).toBe('#,##0.00');
    // montant negatif en rouge
    expect(sheet.getCell('B6').font?.color?.argb).toBe('FFD92D20');
    expect(sheet.getCell('A7').value).toBe('Total');
  });
});

describe('telechargement des exports', () => {
  const { app } = createTestApp();

  test('treasury CSV', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/tresorerie/export?format=csv&siren=552100554');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.headers['content-disposition']).toMatch(
      /attachment; filename="tresorerie_.*\.csv"/,
    );
    expect(response.text).toContain("ANNONCES DE TRÉSORERIE DE L'ENTREPRISE GARAGE LEROY");
    expect(response.text).toMatch(/EXTRAIT DU \d{2}\/\d{2}\/\d{4}/);
    expect(response.text).toContain('552100554;Garage Leroy;2;EUR;-220,00');
  });

  test('treasury XLS', async () => {
    const response = await (
      await loginAs(app, 'po')
    )
      .get('/po/tresorerie/export?format=xls')
      .buffer(true)
      .parse(binary);

    expect(response.headers['content-type']).toContain('spreadsheetml');
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(response.body);
    expect(workbook.getWorksheet('Rapport')!.getCell('A1').value).toBe(
      'ANNONCES DE TRÉSORERIE DE TOUS LES COMPTES CLIENTS — SOLDE GLOBAL',
    );
  });

  test('all remises as PDF, landscape', async () => {
    const response = await (
      await loginAs(app, 'po')
    )
      .get('/po/remises/export?format=pdf&lignes=10')
      .buffer(true)
      .parse(binary);
    const content = response.body.toString('utf8');

    expect(response.headers['content-type']).toContain('application/pdf');
    expect(content).toContain('landscape=true');
    expect(content).toContain('LISTE DES REMISES DE TOUTES LES ENTREPRISES');
    for (const numero of ['R000001', 'R000002', 'R000003', 'R000004']) {
      expect(content).toContain(numero);
    }
  });

  test('detail of one remise', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/remises/R000003/export?format=csv');

    expect(response.text).toContain(
      "DÉTAIL DES TRANSACTIONS DE LA REMISE R000003 DE L'ENTREPRISE GARAGE LEROY N° SIREN 552 100 554",
    );
    expect(response.text).toContain('49701*******0001');
    expect(response.text).toContain('Total;;;;;EUR;-220,00;-');
  });

  test('unknown format -> 400', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie/export?format=doc');

    expect(response.status).toBe(400);
  });

  test('client export only own data', async () => {
    const response = await (
      await loginAs(app, 'client')
    ).get('/client/remises/export?format=csv&siren=552100554');

    expect(response.text).toContain('R000001');
    expect(response.text).not.toContain('Garage Leroy');
  });

  test('client cannot export detail of another company remise', async () => {
    const response = await (
      await loginAs(app, 'client')
    ).get('/client/remises/R000003/export?format=csv');

    expect(response.status).toBe(404);
  });

  test('screens have radio buttons for the 3 formats', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/remises');

    expect(response.text).toContain('action="/po/remises/export"');
    expect(response.text).toContain('action="/po/remises/R000001/export"');
    expect(response.text).toMatch(/type="radio"[^>]*value="xls"/);
    expect(response.text).toMatch(/type="radio"[^>]*value="csv"/);
    expect(response.text).toMatch(/type="radio"[^>]*value="pdf"/);
  });
});
