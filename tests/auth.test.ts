import bcrypt from 'bcrypt';
import request from 'supertest';

import { authenticate, shouldShowLastAttemptWarning } from '../src/services/authService';
import type { UserRecord } from '../src/services/userRepository';
import { createTestApp } from './helpers/testApp';

// Tests écrits pendant l'Epic 6. Le service est testé seul, l'écran via Supertest.

describe('authenticate', () => {
  const user: UserRecord = {
    id: 1,
    login: 'client',
    passwordHash: bcrypt.hashSync('secret', 4),
    role: 'client',
    siren: '123456789',
  };
  const findUser = { findByLogin: async (login: string) => (login === user.login ? user : null) };

  test('bon mot de passe : on renvoie l utilisateur sans le hash', async () => {
    const result = await authenticate('client', 'secret', findUser);

    expect(result).toEqual({ login: 'client', role: 'client', siren: '123456789' });
  });

  test('mauvais mot de passe', async () => {
    expect(await authenticate('client', 'mauvais', findUser)).toBeNull();
  });

  test('identifiant qui n existe pas', async () => {
    expect(await authenticate('inconnu', 'secret', findUser)).toBeNull();
  });

  test('champs vides', async () => {
    expect(await authenticate('', '', findUser)).toBeNull();
  });

  test('le bandeau dernier essai sort à partir du 2e échec', () => {
    expect(shouldShowLastAttemptWarning(1)).toBe(false);
    expect(shouldShowLastAttemptWarning(2)).toBe(true);
    expect(shouldShowLastAttemptWarning(3)).toBe(true);
  });
});

describe('page de connexion', () => {
  const { app } = createTestApp();

  test('le formulaire a le champ login, le mot de passe et le bouton oeil', async () => {
    const response = await request(app).get('/connexion');

    expect(response.status).toBe(200);
    expect(response.text).toContain('name="login"');
    expect(response.text).toContain('type="password"');
    expect(response.text).toContain('bouton-oeil');
    expect(response.text).not.toContain('dernier essai');
    expect(response.text).not.toContain('nav-principale');
  });

  test('1er échec : message d erreur mais pas de bandeau', async () => {
    const response = await request(app)
      .post('/connexion')
      .type('form')
      .send({ login: 'inconnu1', password: 'mauvais' });

    expect(response.status).toBe(401);
    expect(response.text).toContain('Identifiant ou mot de passe incorrect');
    expect(response.text).not.toContain('dernier essai');
  });

  test('2e échec : bandeau ATTENTION dernier essai', async () => {
    const agent = request.agent(app);

    await agent.post('/connexion').type('form').send({ login: 'inconnu2', password: 'mauvais' });
    const response = await agent
      .post('/connexion')
      .type('form')
      .send({ login: 'inconnu2', password: 'mauvais' });

    expect(response.text).toContain("ATTENTION : C'est votre dernier essai...");
  });

  test('3e échec : identifiant bloqué même avec le bon mot de passe', async () => {
    const { app: freshApp } = createTestApp();
    const attempt = (password: string) =>
      request(freshApp).post('/connexion').type('form').send({ login: 'client', password });

    await attempt('mauvais');
    await attempt('mauvais');
    await attempt('mauvais');
    const blocked = await attempt('client123');

    expect(blocked.status).toBe(429);
    expect(blocked.text).toContain('cet identifiant est bloqué');
    // le blocage ne doit pas toucher les autres comptes
    const other = await request(freshApp)
      .post('/connexion')
      .type('form')
      .send({ login: 'po', password: 'po123' });
    expect(other.headers.location).toBe('/po');
  });

  test.each([
    ['admin', 'admin123', '/admin'],
    ['po', 'po123', '/po'],
    ['client', 'client123', '/client'],
  ])('connexion %s -> %s', async (login, password, home) => {
    const response = await request(app).post('/connexion').type('form').send({ login, password });

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe(home);
  });

  test('session conservée puis déconnexion', async () => {
    const agent = request.agent(app);
    await agent.post('/connexion').type('form').send({ login: 'po', password: 'po123' });

    // une fois connecté, /connexion renvoie vers son espace, et /po affiche Déconnexion
    expect((await agent.get('/connexion')).headers.location).toBe('/po');
    expect((await agent.get('/po')).text).toContain('Déconnexion');

    const logoutResponse = await agent.post('/deconnexion');
    expect(logoutResponse.headers.location).toBe('/connexion');
    expect((await agent.get('/connexion')).status).toBe(200);
  });
});
