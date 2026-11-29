import { prisma } from '../../src/lib/prisma';
import { prismaStatsRepository } from '../../src/services/prismaStatsRepository';
import { resetDatabase, seedFixtures } from './fixtures';

// La règle de gestion est celle de la table Impaye, pas le signe du montant.

beforeAll(async () => {
  await resetDatabase();
  await seedFixtures();
});

afterAll(async () => {
  await resetDatabase();
  await prisma.$disconnect();
});

describe('prismaStatsRepository.evolution', () => {
  test('sépare impayés et chiffre d affaires sur un mois', async () => {
    const points = await prismaStatsRepository.evolution({
      dateDebut: '2026-06-01',
      dateFin: '2026-06-30',
      granularity: 'month',
    });

    expect(points).toEqual([
      { period: '2026-06', unpaidAmount: 370, unpaidCount: 2, revenue: 200.5 },
    ]);
  });

  test('filtre par SIREN', async () => {
    const points = await prismaStatsRepository.evolution({
      siren: '552100554',
      dateDebut: '2026-06-01',
      dateFin: '2026-06-30',
      granularity: 'month',
    });

    expect(points[0].unpaidAmount).toBe(250);
    expect(points[0].unpaidCount).toBe(1);
    expect(points[0].revenue).toBe(30);
  });

  test('granularité jour', async () => {
    const points = await prismaStatsRepository.evolution({
      dateDebut: '2026-06-02',
      dateFin: '2026-06-04',
      granularity: 'day',
    });

    expect(points.map((point) => point.period)).toEqual(['2026-06-02', '2026-06-03', '2026-06-04']);
  });
});

describe('prismaStatsRepository.byMotif', () => {
  test('répartition triée par montant décroissant', async () => {
    const slices = await prismaStatsRepository.byMotif({
      dateDebut: '2026-06-01',
      dateFin: '2026-06-30',
      granularity: 'month',
    });

    expect(slices.map((slice) => slice.code)).toEqual(['02', '01']);
    expect(slices.map((slice) => slice.amount)).toEqual([250, 120]);
  });
});
