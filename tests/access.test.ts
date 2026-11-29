import request from 'supertest';

import { createTestApp, loginAs } from './helpers/testApp';

// Epic 7 : le middleware requireRole doit renvoyer chacun dans SON espace.
// On couvre aussi les routes d'export, ce sont les plus faciles à oublier.

describe('access control', () => {
  const { app } = createTestApp();

  test.each(['/admin', '/admin/comptes', '/po', '/po/remises', '/client', '/client/impayes'])(
    'anonyme sur %s -> /connexion',
    async (url) => {
      const response = await request(app).get(url);

      expect(response.status).toBe(302);
      expect(response.headers.location).toBe('/connexion');
    },
  );

  test.each(['/po', '/po/tresorerie', '/client', '/client/remises'])(
    'admin sur %s -> /admin (TS4)',
    async (url) => {
      const response = await (await loginAs(app, 'admin')).get(url);

      expect(response.status).toBe(302);
      expect(response.headers.location).toBe('/admin');
    },
  );

  test('client sur /po/remises -> /client', async () => {
    const response = await (await loginAs(app, 'client')).get('/po/remises');

    expect(response.headers.location).toBe('/client');
  });

  test('client sur /admin/comptes -> /client', async () => {
    const response = await (await loginAs(app, 'client')).get('/admin/comptes');

    expect(response.headers.location).toBe('/client');
  });

  test('po sur /admin -> /po', async () => {
    const response = await (await loginAs(app, 'po')).get('/admin');

    expect(response.headers.location).toBe('/po');
  });

  test('après logout, plus accès à l espace', async () => {
    const agent = await loginAs(app, 'po');
    await agent.post('/deconnexion');

    expect((await agent.get('/po')).headers.location).toBe('/connexion');
  });
});
