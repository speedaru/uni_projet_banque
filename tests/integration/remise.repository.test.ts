import { prisma } from '../../src/lib/prisma';
import { prismaRemiseRepository } from '../../src/services/prismaRemiseRepository';
import { resetDatabase, seedFixtures } from './fixtures';

beforeAll(async () => {
  await resetDatabase();
  await seedFixtures();
});

afterAll(async () => {
  await resetDatabase();
  await prisma.$disconnect();
});

describe('prismaRemiseRepository', () => {
  test('trie par date décroissante et pagine', async () => {
    const page1 = await prismaRemiseRepository.search({}, { page: 1, pageSize: 2 });
    const page2 = await prismaRemiseRepository.search({}, { page: 2, pageSize: 2 });

    expect(page1.total).toBe(3);
    expect(page1.rows.map((row) => row.numero)).toEqual(['R000003', 'R000002']);
    expect(page2.rows.map((row) => row.numero)).toEqual(['R000001']);
  });

  test('filtre par SIREN', async () => {
    const { rows, total } = await prismaRemiseRepository.search(
      { siren: '552100554' },
      { page: 1, pageSize: 10 },
    );

    expect(total).toBe(1);
    expect(rows[0].numero).toBe('R000002');
  });

  test('filtre par période et par numéro', async () => {
    const parDate = await prismaRemiseRepository.search(
      { dateDebut: '2026-06-03', dateFin: '2026-06-04' },
      { page: 1, pageSize: 10 },
    );
    const parNumero = await prismaRemiseRepository.search(
      { numero: 'r000001' },
      { page: 1, pageSize: 10 },
    );

    expect(parDate.rows.map((row) => row.numero)).toEqual(['R000003', 'R000002']);
    expect(parNumero.rows.map((row) => row.numero)).toEqual(['R000001']);
  });

  test('le détail remonte les transactions et calcule le total', async () => {
    const remise = await prismaRemiseRepository.findByNumero('R000002');

    expect(remise).not.toBeNull();
    expect(remise!.transactionCount).toBe(2);
    expect(remise!.totalAmount).toBe(-220);
    expect(remise!.transactions.map((t) => t.montant).sort((a, b) => a - b)).toEqual([-250, 30]);
  });

  test('numéro inconnu -> null', async () => {
    expect(await prismaRemiseRepository.findByNumero('R999999')).toBeNull();
  });
});
