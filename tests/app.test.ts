import request from 'supertest';

import { createTestApp } from './helpers/testApp';

// smoke test du routeur racine
describe('GET /', () => {
  test('redirect to /connexion', async () => {
    const { app } = createTestApp();
    const response = await request(app).get('/');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/connexion');
  });
});
