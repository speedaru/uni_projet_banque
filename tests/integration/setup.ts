// Base de test dédiée : TEST_DATABASE_URL prioritaire, sinon DATABASE_URL.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
process.env.NODE_ENV = 'test';
