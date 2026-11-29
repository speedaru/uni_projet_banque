import { prisma } from '../../src/lib/prisma';
import { MOTIFS_IMPAYES } from '../../src/lib/motifs';

// Jeu de données minimal, entièrement déterministe et remis à zéro avant chaque suite.
// Deux entreprises, deux devises, des impayés et des transactions saines.

export async function resetDatabase() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "Impaye", "Transaction", "Remise", "Utilisateur", "Entreprise", "MotifImpaye" RESTART IDENTITY CASCADE',
  );
}

export async function seedFixtures() {
  for (const motif of MOTIFS_IMPAYES) {
    await prisma.motifImpaye.create({ data: motif });
  }

  await prisma.entreprise.createMany({
    data: [
      { siren: '123456789', raisonSociale: 'Boutique Demo' },
      { siren: '552100554', raisonSociale: 'Garage Leroy' },
    ],
  });

  const remise1 = await prisma.remise.create({
    data: {
      numero: 'R000001',
      siren: '123456789',
      dateTraitement: new Date('2026-06-02'),
      devise: 'EUR',
    },
  });
  const remise2 = await prisma.remise.create({
    data: {
      numero: 'R000002',
      siren: '552100554',
      dateTraitement: new Date('2026-06-03'),
      devise: 'EUR',
    },
  });
  const remise3 = await prisma.remise.create({
    data: {
      numero: 'R000003',
      siren: '123456789',
      dateTraitement: new Date('2026-06-04'),
      devise: 'USD',
    },
  });

  const transaction = (
    remiseId: number,
    numeroAutorisation: string,
    montant: number,
    devise = 'EUR',
  ) =>
    prisma.transaction.create({
      data: {
        remiseId,
        dateVente: new Date('2026-06-01'),
        numeroCarte: `49701*******${numeroAutorisation.slice(-4)}`,
        reseau: 'CB',
        numeroAutorisation,
        devise,
        montant,
      },
    });

  const t1 = await transaction(remise1.id, '000001', 100);
  const t2 = await transaction(remise1.id, '000002', 50.5);
  const t3 = await transaction(remise2.id, '000003', -250);
  const t4 = await transaction(remise2.id, '000004', 30);
  const t5 = await transaction(remise3.id, '000005', 20, 'USD');
  const t6 = await transaction(remise1.id, '000006', -120);

  await prisma.impaye.createMany({
    data: [
      { transactionId: t3.id, numeroDossier: 'D0001', motifCode: '02' },
      { transactionId: t6.id, numeroDossier: 'D0002', motifCode: '01' },
    ],
  });

  return { t1, t2, t3, t4, t5, t6 };
}
