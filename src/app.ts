import connectPgSimple from 'connect-pg-simple';
import express, { NextFunction, Request, Response } from 'express';
import session from 'express-session';
import path from 'node:path';
import { Pool } from 'pg';

import { formatAmount, formatIsoDate } from './lib/format';
import { icon } from './lib/icons';
import './lib/session';
import { createAdminPagesRouter } from './routes/admin';
import { createAuthRouter } from './routes/auth';
import { createBusinessPagesRouter, createHomeLoader } from './routes/business';
import { indexRouter } from './routes/index';
import { createRoleRouter } from './routes/roles';
import { PdfRenderer, puppeteerPdfRenderer } from './services/export/pdfExport';
import { createLoginThrottle } from './services/loginThrottle';
import { prismaRemiseRepository } from './services/prismaRemiseRepository';
import { prismaStatsRepository } from './services/prismaStatsRepository';
import { prismaTreasuryRepository } from './services/prismaTreasuryRepository';
import { prismaUnpaidRepository } from './services/prismaUnpaidRepository';
import { prismaUserRepository } from './services/prismaUserRepository';
import type { RemiseRepository } from './services/remiseRepository';
import type { StatsRepository } from './services/statsRepository';
import type { TreasuryRepository } from './services/treasuryRepository';
import type { UnpaidRepository } from './services/unpaidRepository';
import type { UserRepository } from './services/userRepository';

// Dépendances de l'application. Les tests passent des versions en mémoire
// pour ne pas avoir besoin de base de données.
export interface AppDependencies {
  users?: UserRepository;
  treasury?: TreasuryRepository;
  remises?: RemiseRepository;
  unpaid?: UnpaidRepository;
  stats?: StatsRepository;
  // Génération des PDF (Puppeteer en vrai, version factice dans les tests)
  renderPdf?: PdfRenderer;
}

export function createApp({
  users = prismaUserRepository,
  treasury = prismaTreasuryRepository,
  remises = prismaRemiseRepository,
  unpaid = prismaUnpaidRepository,
  stats = prismaStatsRepository,
  renderPdf = puppeteerPdfRenderer,
}: AppDependencies = {}) {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';

  // Le secret de session ne doit jamais avoir de valeur par défaut en production :
  // on préfère un démarrage qui échoue à une application qui tourne avec un secret public.
  const sessionSecret = process.env.SESSION_SECRET;
  if (isProduction && !sessionSecret) {
    throw new Error('SESSION_SECRET est obligatoire en production (voir .env.example).');
  }

  // Derrière le reverse proxy (Apache) : sans cela Express ne voit que du HTTP en interne
  // et refuserait d'envoyer le cookie de session marqué « secure ».
  if (isProduction) {
    app.set('trust proxy', 1);
  }

  // En-têtes de sécurité de base (pas de « X-Powered-By: Express », pas d'affichage en iframe)
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
    });
    next();
  });

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));

  // Fonctions de formatage disponibles dans toutes les vues
  app.locals.formatAmount = formatAmount;
  app.locals.formatIsoDate = formatIsoDate;
  app.locals.icon = icon;

  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(
    '/vendor/chart.js',
    express.static(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist')),
  );

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());

  // En production les sessions sont stockées dans PostgreSQL : le stockage en mémoire
  // par défaut déconnecterait tout le monde à chaque redémarrage (déploiement, `pm2 restart`)
  // et ne libère jamais la mémoire des sessions expirées.
  // En développement et dans les tests, on garde la mémoire : aucune base n'est nécessaire.
  const PgStore = connectPgSimple(session);
  const sessionStore = isProduction
    ? new PgStore({
        pool: new Pool({ connectionString: process.env.DATABASE_URL }),
        createTableIfMissing: true,
      })
    : undefined;

  app.use(
    session({
      store: sessionStore,
      secret: sessionSecret ?? 'secret-de-developpement',
      resave: false,
      saveUninitialized: false,
      // secure : cookie envoyé uniquement en HTTPS une fois déployé.
      // sameSite « lax » : le navigateur n'envoie pas le cookie sur une requête POST
      // venant d'un autre site, ce qui bloque les attaques CSRF sur nos formulaires.
      cookie: { httpOnly: true, sameSite: 'lax', secure: isProduction },
    }),
  );

  // Utilisateur connecté accessible dans toutes les vues (bouton de déconnexion)
  app.use((req, res, next) => {
    res.locals.user = req.session.user;
    next();
  });

  app.use('/', indexRouter);
  app.use(createAuthRouter(users, createLoginThrottle()));
  app.use(createRoleRouter('admin', createAdminPagesRouter(users)));
  const business = { treasury, remises, unpaid, stats, renderPdf };
  const loadHome = createHomeLoader(business);
  app.use(createRoleRouter('po', createBusinessPagesRouter('/po', business), loadHome));
  app.use(createRoleRouter('client', createBusinessPagesRouter('/client', business), loadHome));

  // Page introuvable
  app.use((req, res) => {
    res.status(404).render('erreur', {
      titre: 'Page introuvable',
      code: 404,
      message: "La page demandée n'existe pas ou a été déplacée.",
    });
  });

  // Erreur inattendue : on la journalise, sans jamais afficher de détail technique à l'utilisateur
  app.use((error: unknown, req: Request, res: Response, _next: NextFunction) => {
    console.error(error);
    res.status(500).render('erreur', {
      titre: 'Erreur',
      code: 500,
      message: 'Une erreur inattendue est survenue. Veuillez réessayer dans quelques instants.',
    });
  });

  return app;
}
