import { navigation, Role } from '../src/lib/navigation';
import { createTestApp, loginAs } from './helpers/testApp';

// Vérifie que chaque espace a bien son menu et rien d'autre (Epic 7, TS1 à TS4).

describe('menus par espace', () => {
  const { app } = createTestApp();

  test.each([
    ['admin', '/admin', 'Espace Administrateur'],
    ['po', '/po', 'Espace Product Owner'],
    ['client', '/client', 'Espace Client'],
  ] as const)('%s arrive sur son accueil', async (role, url, titre) => {
    const agent = await loginAs(app, role);
    const response = await agent.get(url);

    expect(response.status).toBe(200);
    expect(response.text).toContain(titre);
  });

  test('tous les liens du menu PO sont là', async () => {
    const response = await (await loginAs(app, 'po')).get('/po');

    for (const link of navigation.po) {
      expect(response.text).toContain(`href="${link.href}"`);
    }
  });

  test('lien courant avec aria-current', async () => {
    const response = await (await loginAs(app, 'client')).get('/client/remises');

    expect(response.text).toMatch(/href="\/client\/remises"\s+aria-current="page"/);
  });

  test('pas de lien métier dans le menu admin', async () => {
    const response = await (await loginAs(app, 'admin')).get('/admin');

    expect(response.text).not.toMatch(/tresorerie|remises|impayes|statistiques/);
  });

  test('pas de mélange entre menu PO et client', async () => {
    const response = await (await loginAs(app, 'client')).get('/client');

    expect(response.text).not.toContain('href="/po');
    expect(response.text).not.toContain('href="/admin');
  });

  // Chaque entrée de menu doit mener à un écran réel (on a supprimé les pages « à venir »)
  const menuLinks = (Object.keys(navigation) as Role[]).flatMap((role) =>
    navigation[role].map((link): [Role, string] => [role, link.href]),
  );

  test.each(menuLinks)('%s : GET %s = écran développé', async (role, url) => {
    const response = await (await loginAs(app, role)).get(url);

    expect(response.status).toBe(200);
    expect(response.text).not.toContain('prochaine phase');
  });
});
