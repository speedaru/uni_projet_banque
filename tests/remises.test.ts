import { pageCount, parsePagination, parseRemiseFilters } from '../src/services/remiseService';
import { createTestApp, loginAs } from './helpers/testApp';

// numeros de remise affichés (lignes du tableau)
const remisesInPage = (html: string) =>
  [...html.matchAll(/<span class="numero-remise">(R\d+)<\/span>/g)].map((match) => match[1]);

describe('remiseService', () => {
  test('lecture des criteres', () => {
    const { filters, errors } = parseRemiseFilters({
      siren: '123 456 789',
      raisonSociale: ' Boutique ',
      dateDebut: '2026-06-01',
      dateFin: '2026-06-30',
      numero: 'R0001',
    });

    expect(errors).toEqual([]);
    expect(filters).toEqual({
      siren: '123456789',
      raisonSociale: 'Boutique',
      dateDebut: '2026-06-01',
      dateFin: '2026-06-30',
      numero: 'R0001',
    });
  });

  test('date debut apres date fin = refus', () => {
    const { errors } = parseRemiseFilters({ dateDebut: '2026-07-01', dateFin: '2026-06-01' });

    expect(errors).toEqual(['La date de début doit être antérieure ou égale à la date de fin.']);
  });

  test('date invalide', () => {
    expect(parseRemiseFilters({ dateFin: 'demain' }).errors).toEqual([
      'La date de fin est invalide.',
    ]);
  });

  test('pagination bornée aux valeurs proposées', () => {
    expect(parsePagination({ lignes: '25', page: '3' })).toEqual({ pageSize: 25, page: 3 });
    expect(parsePagination({ lignes: '1000', page: '-2' })).toEqual({ pageSize: 10, page: 1 });
  });

  test('nombre de pages', () => {
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(52, 25)).toBe(3);
  });
});

describe('ecran recherche de remises', () => {
  const { app } = createTestApp();

  test('le PO voit tout + nombre de résultats', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/remises');

    expect(response.status).toBe(200);
    expect(response.text).toContain('4 résultats');
    expect(remisesInPage(response.text)).toEqual(['R000004', 'R000002', 'R000003', 'R000001']);
  });

  test('détail des transactions', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/remises?numero=R000003');

    expect(response.text).toContain('Transactions de la remise R000003');
    expect(response.text).toContain('49701*******0001');
    expect(response.text).toContain('bouton-deplier');
  });

  test('recherche par numéro (US7)', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/remises?numero=r000002');

    expect(remisesInPage(response.text)).toEqual(['R000002']);
    expect(response.text).toContain('1 résultat');
  });

  test('filtre période', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/remises?dateDebut=2026-06-02&dateFin=2026-06-02');

    expect(remisesInPage(response.text)).toEqual(['R000003', 'R000001']);
  });

  test('montant négatif en rouge (US6)', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/remises?numero=R000003');

    expect(response.text).toMatch(/class="nombre negatif">-220,00/);
    expect(response.text).toContain('sens-debit');
  });

  test('pagination', async () => {
    const agent = await loginAs(app, 'po');

    const page1 = await agent.get('/po/remises?lignes=10&page=1');
    expect(page1.text).not.toContain('Page <strong>');

    // 4 remises et 10 lignes/page : la page 2 doit être vide
    const page2 = await agent.get('/po/remises?lignes=10&page=2');
    expect(remisesInPage(page2.text)).toEqual([]);
    expect(page2.text).toContain('4 résultats');
  });

  test('client limité à son SIREN même en trichant sur l URL', async () => {
    const response = await (
      await loginAs(app, 'client')
    ).get('/client/remises?siren=552100554&raisonSociale=Garage');

    expect(remisesInPage(response.text)).toEqual(['R000002', 'R000001']);
    expect(response.text).not.toContain('Garage Leroy');
  });

  test('critères invalides = message', async () => {
    const response = await (
      await loginAs(app, 'po')
    ).get('/po/remises?dateDebut=2026-07-01&dateFin=2026-06-01');

    expect(response.text).toContain('antérieure ou égale');
    expect(remisesInPage(response.text)).toEqual([]);
  });

  test('admin refusé', async () => {
    const response = await (await loginAs(app, 'admin')).get('/po/remises');

    expect(response.headers.location).toBe('/admin');
  });
});
