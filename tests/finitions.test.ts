import request from 'supertest';

import { createLoginThrottle, LOCK_DURATION_MS } from '../src/services/loginThrottle';
import { createTestApp, loginAs } from './helpers/testApp';

// Dernière passe (finition) : throttle de connexion, pages d'erreur, accueil.

describe('loginThrottle', () => {
  test('bloque au 3e échec, se débloque après LOCK_DURATION_MS', () => {
    let now = 0;
    const throttle = createLoginThrottle(() => now);

    throttle.recordFailure('Client');
    throttle.recordFailure('client');
    expect(throttle.remainingLock('client')).toBe(0);

    throttle.recordFailure('CLIENT ');
    expect(throttle.remainingLock('client')).toBe(LOCK_DURATION_MS);

    now = LOCK_DURATION_MS + 1;
    expect(throttle.remainingLock('client')).toBe(0);
  });

  test('un succès remet le compteur à 0', () => {
    const throttle = createLoginThrottle(() => 0);

    throttle.recordFailure('po');
    throttle.recordFailure('po');
    throttle.recordSuccess('po');
    throttle.recordFailure('po');

    expect(throttle.remainingLock('po')).toBe(0);
  });
});

describe('pages erreur + headers', () => {
  const { app } = createTestApp();

  test('404 sur une URL inconnue', async () => {
    const response = await request(app).get('/cette-page-n-existe-pas');

    expect(response.status).toBe(404);
    expect(response.text).toContain('Page introuvable');
    expect(response.text).toContain('href="/connexion"');
  });

  test('404 avec retour vers son espace quand connecté', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/inconnu');

    expect(response.status).toBe(404);
    // EJS encode l apostrophe
    expect(response.text).toContain('Retour à l&#39;accueil');
    expect(response.text).toContain('class="bouton bouton-principal" href="/po"');
  });

  test('security headers + x-powered-by removed', async () => {
    const response = await request(app).get('/connexion');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});

describe('accueil + evolution tresorerie', () => {
  const { app } = createTestApp();

  test('indicateurs sur l accueil PO', async () => {
    const response = await (await loginAs(app, 'po')).get('/po');

    expect(response.text).toContain("En un coup d'œil");
    expect(response.text).toContain('Solde global');
    expect(response.text).toContain('Comptes en négatif');
    // 150,50 + 20 - 220 + 945
    expect(response.text).toContain('895,50 EUR');
  });

  test('client limité à son entreprise', async () => {
    const response = await (await loginAs(app, 'client')).get('/client');

    // 150,50 + 20
    expect(response.text).toContain('170,50 EUR');
    expect(response.text).not.toContain('Comptes en négatif');
  });

  test('pas d indicateurs métier pour l admin', async () => {
    const response = await (await loginAs(app, 'admin')).get('/admin');

    expect(response.text).not.toContain("En un coup d'œil");
  });

  test('graphique evolution branché (Epic 1 US7)', async () => {
    const response = await (await loginAs(app, 'po')).get('/po/tresorerie?siren=552100554');

    expect(response.text).toContain(
      'data-graphique-tresorerie="/po/statistiques/donnees?periode=4mois&amp;siren=552100554"',
    );
    expect(response.text).toContain('/js/tresorerie.js');
  });
});
