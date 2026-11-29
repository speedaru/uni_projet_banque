// Création d'un compte réel (admin, PO ou client) sur la base ciblée par DATABASE_URL.
// Usage : npm run compte:creer -- --login=... --role=po
// Le mot de passe est demandé sur l'entrée standard s'il n'est pas passé en --password.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import { createInterface } from 'node:readline/promises';

import { PrismaClient } from '../src/generated/prisma/client';

const ROLES = ['admin', 'po', 'client'] as const;
type Role = (typeof ROLES)[number];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function readArgs() {
  const args = new Map<string, string>();
  for (const arg of process.argv.slice(2)) {
    const [key, ...rest] = arg.replace(/^--/, '').split('=');
    args.set(key, rest.join('='));
  }
  return args;
}

async function demanderMotDePasse(): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question('Mot de passe (8 caractères minimum) : ');
  rl.close();
  return password;
}

async function main() {
  const args = readArgs();
  const login = args.get('login')?.trim();
  const role = args.get('role')?.trim() as Role | undefined;
  const siren = args.get('siren')?.trim();
  const raisonSociale = args.get('raison-sociale')?.trim();

  if (!login || !/^[a-zA-Z0-9._-]{3,50}$/.test(login)) {
    throw new Error('--login obligatoire : 3 à 50 caractères (lettres, chiffres, . _ -).');
  }
  if (!role || !ROLES.includes(role)) {
    throw new Error(`--role obligatoire, parmi : ${ROLES.join(', ')}.`);
  }
  if (role === 'client' && (!siren || !/^\d{9}$/.test(siren))) {
    throw new Error('--siren obligatoire pour un client : 9 chiffres.');
  }
  if (role === 'client' && (!raisonSociale || raisonSociale.length > 20)) {
    throw new Error('--raison-sociale obligatoire pour un client : 20 caractères maximum.');
  }

  const password = args.get('password') ?? (await demanderMotDePasse());
  if (password.length < 8) {
    throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
  }

  if (await prisma.utilisateur.findUnique({ where: { login } })) {
    throw new Error(`Le login « ${login} » existe déjà.`);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.utilisateur.create({
    data: {
      login,
      passwordHash,
      role,
      ...(role === 'client'
        ? {
            entreprise: {
              connectOrCreate: {
                where: { siren: siren! },
                create: { siren: siren!, raisonSociale: raisonSociale! },
              },
            },
          }
        : {}),
    },
  });

  console.log(`Compte ${role} « ${login} » créé.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
