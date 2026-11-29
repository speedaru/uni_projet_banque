import { prisma } from '../../src/lib/prisma';
import { prismaTreasuryRepository } from '../../src/services/prismaTreasuryRepository';
import { resetDatabase, seedFixtures } from './fixtures';

// VÃ©rifie la requÃªte SQL rÃ©elle de cumul, y compris le regroupement par devise.

beforeAll(async () => {
  await resetDatabase();
  await seedFixtures();
});

afterAll(async () => {
  await resetDatabase();
  await prisma.$disconnect();
});

describe('prismaTreasuryRepository.findAnnouncements', () => {
  test('cumule par entreprise et par devise', async () => {
    const rows = await prismaTreasuryRepository.findAnnouncements({ siren: '123456789' });

    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.devise).sort()).toEqual(['EUR', 'USD']);
    expect(rows.find((row) => row.devise === 'EUR')!.totalAmount).toBe(30.5);
    expect(rows.find((row) => row.devise === 'USD')!.totalAmount).toBe(20);
  });

  test('filtre par raison sociale, insensible Ã  la casse', async () => {
    const rows = await prismaTreasuryRepository.findAnnouncements({ raisonSociale: 'garage' });

    expect(rows).toHaveLength(1);
    expect(rows[0].siren).toBe('552100554');
    expect(rows[0].transactionCount).toBe(2);
    expect(rows[0].totalAmount).toBe(-220);
  });

  test('filtre par date de valeur', async () => {
    const rows = await prismaTreasuryRepository.findAnnouncements({ dateValeur: '2026-06-02' });

    expect(rows).toEqual([
      {
        siren: '123456789',
        raisonSociale: 'Boutique Demo',
        devise: 'EUR',
        transactionCount: 3,
        totalAmount: 30.5,
      },
    ]);
  });

  test('les impayÃ©s entrent dans le cumul avec leur signe', async () => {
    const rows = await prismaTreasuryRepository.findAnnouncements({
      siren: '552100554',
      dateValeur: '2026-06-03',
    });

    expect(rows[0].totalAmount).toBe(-220);
  });
});
