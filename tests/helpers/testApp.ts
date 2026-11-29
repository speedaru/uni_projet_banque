import bcrypt from 'bcrypt';
import request from 'supertest';

import { createApp } from '../../src/app';
import type { Role } from '../../src/lib/navigation';
import type { PdfRenderer } from '../../src/services/export/pdfExport';
import type { RemiseRepository, RemiseRow } from '../../src/services/remiseRepository';
import type {
  MotifSlice,
  StatsFilters,
  StatsPoint,
  StatsRepository,
} from '../../src/services/statsRepository';
import type { TreasuryRepository, TreasuryRow } from '../../src/services/treasuryRepository';
import type {
  UnpaidFilters,
  UnpaidRepository,
  UnpaidRow,
  UnpaidSummaryRow,
} from '../../src/services/unpaidRepository';
import type { UserRecord, UserRepository } from '../../src/services/userRepository';

// Dépôt utilisateur en mémoire : comme ça les tests tournent sans PostgreSQL, même en CI.
// Hachage bcrypt round 4, assez pour tester sans perdre une seconde par test.
export function createMemoryUserRepository(): UserRepository & { companies: Map<string, string> } {
  const users: UserRecord[] = [];
  const companies = new Map<string, string>([['123456789', 'Boutique Démo']]);
  let nextId = 1;

  const add = (login: string, password: string, role: Role, siren?: string) => {
    users.push({ id: nextId++, login, passwordHash: bcrypt.hashSync(password, 4), role, siren });
  };
  add('admin', 'admin123', 'admin');
  add('po', 'po123', 'po');
  add('client', 'client123', 'client', '123456789');

  return {
    companies,
    async findByLogin(login) {
      return users.find((user) => user.login === login) ?? null;
    },
    async listClients() {
      return users
        .filter((user) => user.role === 'client')
        .map((user) => ({
          id: user.id,
          login: user.login,
          siren: user.siren ?? '',
          raisonSociale: companies.get(user.siren ?? '') ?? '',
        }));
    },
    async createClient({ login, passwordHash, siren, raisonSociale }) {
      if (!companies.has(siren)) {
        companies.set(siren, raisonSociale);
      }
      users.push({ id: nextId++, login, passwordHash, role: 'client', siren });
    },
    async deleteClient(id) {
      const index = users.findIndex((user) => user.id === id && user.role === 'client');
      if (index === -1) {
        return false;
      }
      users.splice(index, 1);
      return true;
    },
  };
}

// Jeu de remises minimal pour les tests : volontairement petit et fixe.
// 4 remises / 3 entreprises, dont une avec un montant négatif.
export const testRemises = [
  {
    numero: 'R000001',
    siren: '123456789',
    raisonSociale: 'Boutique Démo',
    date: '2026-06-02',
    devise: 'EUR',
    amounts: [100, 50.5],
  },
  {
    numero: 'R000002',
    siren: '123456789',
    raisonSociale: 'Boutique Démo',
    date: '2026-06-03',
    devise: 'EUR',
    amounts: [20],
  },
  {
    numero: 'R000003',
    siren: '552100554',
    raisonSociale: 'Garage Leroy',
    date: '2026-06-02',
    devise: 'EUR',
    amounts: [30, -250],
  },
  {
    numero: 'R000004',
    siren: '456278556',
    raisonSociale: 'Dupont SARL',
    date: '2026-06-03',
    devise: 'USD',
    amounts: [900, 45],
  },
];

// Implémentation mémoire de RemiseRepository, même ordre que la requête SQL (date desc)
export function createMemoryRemiseRepository(): RemiseRepository {
  return {
    async search({ siren, raisonSociale, dateDebut, dateFin, numero, devise }, { page, pageSize }) {
      const matching = testRemises
        .filter(
          (remise) =>
            (!siren || remise.siren === siren) &&
            (!raisonSociale ||
              remise.raisonSociale.toLowerCase().includes(raisonSociale.toLowerCase())) &&
            (!dateDebut || remise.date >= dateDebut) &&
            (!dateFin || remise.date <= dateFin) &&
            (!devise || remise.devise === devise) &&
            (!numero || remise.numero.toLowerCase().includes(numero.toLowerCase())),
        )
        .sort((a, b) => b.date.localeCompare(a.date) || b.numero.localeCompare(a.numero));

      const rows = matching.slice((page - 1) * pageSize, page * pageSize).map(toRemiseRow);
      return { total: matching.length, rows };
    },
    async findByNumero(numero) {
      const remise = testRemises.find((candidate) => candidate.numero === numero);
      return remise ? toRemiseRow(remise) : null;
    },
  };
}

function toRemiseRow(remise: (typeof testRemises)[number]): RemiseRow {
  return {
    numero: remise.numero,
    siren: remise.siren,
    raisonSociale: remise.raisonSociale,
    dateTraitement: remise.date,
    devise: remise.devise,
    transactionCount: remise.amounts.length,
    totalAmount: remise.amounts.reduce((total, amount) => total + amount, 0),
    transactions: remise.amounts.map((montant, index) => ({
      siren: remise.siren,
      dateVente: remise.date,
      numeroCarte: `49701*******000${index}`,
      reseau: 'CB',
      numeroAutorisation: `${remise.numero.slice(-3)}00${index}`,
      devise: remise.devise,
      montant,
    })),
  };
}

// Impayés de test (montants négatifs)
export const testUnpaid: UnpaidRow[] = [
  {
    siren: '552100554',
    raisonSociale: 'Garage Leroy',
    dateVente: '2026-06-01',
    dateRemise: '2026-06-02',
    numeroCarte: '49701*******0001',
    reseau: 'CB',
    numeroDossier: 'D0001',
    devise: 'EUR',
    montant: -250,
    motifCode: '02',
    libelle: 'compte à découvert',
  },
  {
    siren: '552100554',
    raisonSociale: 'Garage Leroy',
    dateVente: '2026-06-09',
    dateRemise: '2026-06-10',
    numeroCarte: '51234*******0002',
    reseau: 'MC',
    numeroDossier: 'D0002',
    devise: 'EUR',
    montant: -45.5,
    motifCode: '05',
    libelle: 'provision insuffisante',
  },
  {
    siren: '123456789',
    raisonSociale: 'Boutique Démo',
    dateVente: '2026-06-03',
    dateRemise: '2026-06-03',
    numeroCarte: '49701*******0003',
    reseau: 'VS',
    numeroDossier: 'D0003',
    devise: 'EUR',
    montant: -120,
    motifCode: '01',
    libelle: 'fraude à la carte',
  },
  {
    siren: '456278556',
    raisonSociale: 'Dupont SARL',
    dateVente: '2026-06-30',
    dateRemise: '2026-07-01',
    numeroCarte: '37123*******0004',
    reseau: 'AE',
    numeroDossier: 'D0004',
    devise: 'EUR',
    montant: -380,
    motifCode: '06',
    libelle: 'opération contestée par le débiteur',
  },
];

// Implémentation mémoire de UnpaidRepository
export function createMemoryUnpaidRepository(): UnpaidRepository {
  const matching = (filters: UnpaidFilters) =>
    testUnpaid.filter(
      (row) =>
        (!filters.siren || row.siren === filters.siren) &&
        (!filters.raisonSociale ||
          row.raisonSociale.toLowerCase().includes(filters.raisonSociale.toLowerCase())) &&
        (!filters.dateDebut || row.dateRemise >= filters.dateDebut) &&
        (!filters.dateFin || row.dateRemise <= filters.dateFin) &&
        (!filters.numeroDossier ||
          row.numeroDossier.toLowerCase().includes(filters.numeroDossier.toLowerCase())) &&
        (!filters.motifCode || row.motifCode === filters.motifCode) &&
        (!filters.devise || row.devise === filters.devise),
    );

  return {
    async search(filters, { key, order }, { page, pageSize }) {
      const direction = order === 'asc' ? 1 : -1;
      const rows = [...matching(filters)].sort((a, b) =>
        key === 'montant'
          ? (Math.abs(a.montant) - Math.abs(b.montant)) * direction
          : a.dateRemise.localeCompare(b.dateRemise) * direction,
      );
      return {
        total: rows.length,
        totalAmount: rows.reduce((total, row) => total + row.montant, 0),
        rows: rows.slice((page - 1) * pageSize, page * pageSize),
      };
    },
    async summaryBySiren(filters) {
      const summary = new Map<string, UnpaidSummaryRow>();
      for (const row of matching(filters)) {
        const line = summary.get(row.siren) ?? {
          siren: row.siren,
          raisonSociale: row.raisonSociale,
          count: 0,
          totalAmount: 0,
        };
        line.count += 1;
        line.totalAmount += row.montant;
        summary.set(row.siren, line);
      }
      return [...summary.values()].sort((a, b) => a.siren.localeCompare(b.siren));
    },
  };
}

// StatsRepository en mémoire. Impayés = testUnpaid, CA = montants positifs des remises.
// Regroupement par mois ou par jour selon la granularité, comme le repository Prisma.
export function createMemoryStatsRepository(): StatsRepository {
  const inScope = (
    { siren, raisonSociale, dateDebut, dateFin, devise }: StatsFilters,
    row: { siren: string; raisonSociale: string; date: string; devise: string },
  ) =>
    (!siren || row.siren === siren) &&
    (!raisonSociale || row.raisonSociale.toLowerCase().includes(raisonSociale.toLowerCase())) &&
    (!devise || row.devise === devise) &&
    row.date >= dateDebut &&
    row.date <= dateFin;

  return {
    async evolution(filters) {
      const periodOf = (date: string) =>
        filters.granularity === 'month' ? date.slice(0, 7) : date;
      const points = new Map<string, StatsPoint>();
      const point = (period: string) => {
        if (!points.has(period)) {
          points.set(period, { period, unpaidAmount: 0, unpaidCount: 0, revenue: 0 });
        }
        return points.get(period)!;
      };
      for (const row of testUnpaid) {
        if (inScope(filters, { ...row, date: row.dateRemise })) {
          const p = point(periodOf(row.dateRemise));
          p.unpaidAmount += -row.montant;
          p.unpaidCount += 1;
        }
      }
      for (const remise of testRemises) {
        if (inScope(filters, remise)) {
          point(periodOf(remise.date)).revenue += remise.amounts
            .filter((amount) => amount > 0)
            .reduce((total, amount) => total + amount, 0);
        }
      }
      return [...points.values()].sort((a, b) => a.period.localeCompare(b.period));
    },
    async byMotif(filters) {
      const slices = new Map<string, MotifSlice>();
      for (const row of testUnpaid) {
        if (inScope(filters, { ...row, date: row.dateRemise })) {
          const slice = slices.get(row.motifCode) ?? {
            code: row.motifCode,
            libelle: row.libelle,
            count: 0,
            amount: 0,
          };
          slice.count += 1;
          slice.amount += -row.montant;
          slices.set(row.motifCode, slice);
        }
      }
      return [...slices.values()].sort((a, b) => b.amount - a.amount);
    },
  };
}

// Faux rendu PDF : on préfixe le HTML d'un en-tête bidon. Ça évite de lancer Chromium
// juste pour vérifier le contenu d'un rapport.
export const fakePdfRenderer: PdfRenderer = async (html, { landscape }) =>
  Buffer.from(`%PDF-FAKE landscape=${landscape}\n${html}`);

// TreasuryRepository en mémoire, on refait le cumul de la requête SQL
export function createMemoryTreasuryRepository(): TreasuryRepository {
  return {
    async findAnnouncements({ siren, raisonSociale, dateValeur, devise }) {
      const rows = new Map<string, TreasuryRow>();
      for (const remise of testRemises) {
        if (
          (siren && remise.siren !== siren) ||
          (raisonSociale &&
            !remise.raisonSociale.toLowerCase().includes(raisonSociale.toLowerCase())) ||
          (dateValeur && remise.date !== dateValeur) ||
          (devise && remise.devise !== devise)
        ) {
          continue;
        }
        const row = rows.get(remise.siren) ?? {
          siren: remise.siren,
          raisonSociale: remise.raisonSociale,
          transactionCount: 0,
          devise: 'EUR',
          totalAmount: 0,
        };
        row.transactionCount += remise.amounts.length;
        row.totalAmount += remise.amounts.reduce((total, amount) => total + amount, 0);
        rows.set(remise.siren, row);
      }
      return [...rows.values()];
    },
  };
}

export function createTestApp() {
  const users = createMemoryUserRepository();
  const treasury = createMemoryTreasuryRepository();
  const remises = createMemoryRemiseRepository();
  const unpaid = createMemoryUnpaidRepository();
  const stats = createMemoryStatsRepository();
  return {
    app: createApp({ users, treasury, remises, unpaid, stats, renderPdf: fakePdfRenderer }),
    users,
  };
}

const passwords: Record<Role, string> = { admin: 'admin123', po: 'po123', client: 'client123' };

// Agent Supertest déjà connecté (il conserve le cookie de session)
export async function loginAs(app: ReturnType<typeof createApp>, role: Role) {
  const agent = request.agent(app);
  await agent.post('/connexion').type('form').send({ login: role, password: passwords[role] });
  return agent;
}
