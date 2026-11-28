/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  // Le client Prisma généré n'est pas du code du projet : il fausserait la couverture
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts', '!src/generated/**'],
};
