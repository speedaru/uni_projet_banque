import { Request, Router } from 'express';

import { navigation, Role, roleLabels } from '../lib/navigation';
import { requireRole } from '../middlewares/requireRole';

// Données supplémentaires de la page d'accueil (ex. indicateurs du PO et du client)
export type HomeLoader = (req: Request) => Promise<Record<string, unknown>>;

// Crée le routeur d'un espace (admin, po ou client) : contrôle d'accès, page d'accueil
// et écrans de l'espace (`pages`).
export function createRoleRouter(role: Role, pages?: Router, loadHome?: HomeLoader) {
  const router = Router();
  const [home] = navigation[role];

  // Toutes les URL de l'espace sont réservées à son profil (Epic 7)
  router.use(home.href, requireRole(role));

  // Variables communes à toutes les vues de l'espace, utilisées par le bandeau de navigation
  router.use(home.href, (req, res, next) => {
    res.locals.role = role;
    res.locals.roleLabel = roleLabels[role];
    res.locals.navigation = navigation[role];
    res.locals.currentPath = req.originalUrl.split('?')[0];
    next();
  });

  router.get(home.href, async (req, res) => {
    const extra = loadHome ? await loadHome(req) : {};
    res.render(`${role}/accueil`, { titre: `Espace ${roleLabels[role]}`, ...extra });
  });

  if (pages) {
    router.use(pages);
  }

  return router;
}
