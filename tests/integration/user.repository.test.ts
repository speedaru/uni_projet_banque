import bcrypt from 'bcrypt';

import { prisma } from '../../src/lib/prisma';
import { prismaUserRepository } from '../../src/services/prismaUserRepository';
import { resetDatabase, seedFixtures } from './fixtures';

beforeAll(async () => {
  await resetDatabase();
  await seedFixtures();
});

afterEach(async () => {
  await prisma.utilisateur.deleteMany({
    where: { login: { in: ['nouveau-client', 'admin-test', 'client-2'] } },
  });
});

afterAll(async () => {
  await resetDatabase();
  await prisma.$disconnect();
});

describe('prismaUserRepository', () => {
  test('crée le client et son entreprise si elle n existe pas', async () => {
    await prismaUserRepository.createClient({
      login: 'nouveau-client',
      passwordHash: await bcrypt.hash('motdepasse', 4),
      siren: '987654321',
      raisonSociale: 'Boulangerie Martin',
    });

    const user = await prismaUserRepository.findByLogin('nouveau-client');
    expect(user?.role).toBe('client');
    expect(user?.siren).toBe('987654321');
    expect(await prisma.entreprise.findUnique({ where: { siren: '987654321' } })).not.toBeNull();
  });

  test('réutilise une entreprise existante', async () => {
    await prismaUserRepository.createClient({
      login: 'client-2',
      passwordHash: await bcrypt.hash('motdepasse', 4),
      siren: '123456789',
      raisonSociale: 'Autre nom',
    });

    const entreprises = await prisma.entreprise.findMany({ where: { siren: '123456789' } });
    expect(entreprises).toHaveLength(1);
  });

  test('la suppression d un client garde ses données comptables', async () => {
    await prismaUserRepository.createClient({
      login: 'nouveau-client',
      passwordHash: await bcrypt.hash('motdepasse', 4),
      siren: '123456789',
      raisonSociale: 'Boutique Demo',
    });
    const user = await prismaUserRepository.findByLogin('nouveau-client');

    expect(await prismaUserRepository.deleteClient(user!.id)).toBe(true);
    expect(await prismaUserRepository.findByLogin('nouveau-client')).toBeNull();
    expect(await prisma.remise.count({ where: { siren: '123456789' } })).toBe(2);
  });

  test('ne supprime pas un admin via deleteClient', async () => {
    const admin = await prisma.utilisateur.create({
      data: {
        login: 'admin-test',
        passwordHash: 'x',
        role: 'admin',
      },
    });

    expect(await prismaUserRepository.deleteClient(admin.id)).toBe(false);
    expect(await prismaUserRepository.findByLogin('admin-test')).not.toBeNull();
  });
});
