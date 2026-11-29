import { prisma } from '../../src/lib/prisma';
import { prismaUnpaidRepository } from '../../src/services/prismaUnpaidRepository';
import { resetDatabase, seedFixtures } from './fixtures';

beforeAll(async () => {
  await resetDatabase();
  await seedFixtures();
});

afterAll(async () => {
  await resetDatabase();
  await prisma.$disconnect();
});

describe('prismaUnpaidRepository', () => {
  test('ne remonte que les transactions rattachées à un impayé', async () => {
    const result = await prismaUnpaidRepository.search(
      {},
      { key: 'date', order: 'desc' },
      { page: 1, pageSize: 20 },
    );

    expect(result.total).toBe(2);
    expect(result.totalAmount).toBe(-370);
    expect(result.rows.map((row) => row.numeroDossier)).toEqual(['D0001', 'D0002']);
  });

  test('tri par montant ascendant = plus petite valeur absolue d abord', async () => {
    const asc = await prismaUnpaidRepository.search(
      {},
      { key: 'montant', order: 'asc' },
      { page: 1, pageSize: 20 },
    );
    const desc = await prismaUnpaidRepository.search(
      {},
      { key: 'montant', order: 'desc' },
      { page: 1, pageSize: 20 },
    );

    expect(asc.rows.map((row) => row.numeroDossier)).toEqual(['D0002', 'D0001']);
    expect(desc.rows.map((row) => row.numeroDossier)).toEqual(['D0001', 'D0002']);
  });

  test('filtres période, motif et dossier', async () => {
    const parDate = await prismaUnpaidRepository.search(
      { dateDebut: '2026-06-03', dateFin: '2026-06-04' },
      { key: 'date', order: 'desc' },
      { page: 1, pageSize: 20 },
    );
    const parMotif = await prismaUnpaidRepository.search(
      { motifCode: '01' },
      { key: 'date', order: 'desc' },
      { page: 1, pageSize: 20 },
    );
    const parDossier = await prismaUnpaidRepository.search(
      { numeroDossier: 'd0001' },
      { key: 'date', order: 'desc' },
      { page: 1, pageSize: 20 },
    );

    expect(parDate.rows.map((row) => row.numeroDossier)).toEqual(['D0001']);
    expect(parMotif.rows.map((row) => row.numeroDossier)).toEqual(['D0002']);
    expect(parDossier.rows.map((row) => row.numeroDossier)).toEqual(['D0001']);
  });

  test('le cumul par SIREN est trié et filtré', async () => {
    const summary = await prismaUnpaidRepository.summaryBySiren({});
    const filtre = await prismaUnpaidRepository.summaryBySiren({ siren: '552100554' });

    expect(summary.map((row) => row.siren)).toEqual(['123456789', '552100554']);
    expect(summary.map((row) => row.totalAmount)).toEqual([-120, -250]);
    expect(filtre).toHaveLength(1);
    expect(filtre[0].count).toBe(1);
  });
});
