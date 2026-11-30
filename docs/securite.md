# Sécurité — notes pour le dossier de conception

Ce document rassemble les choix de sécurité du portail et leurs limites. Il sert de base au
paragraphe « Sécurité » du dossier de conception et aux réponses à préparer pour la soutenance.

## 1. Ce qu'on protège

- Les données monétiques des entreprises : une entreprise ne doit voir que son SIREN, et rien
  d'autre, même en bricolant les URL.
- Les comptes : pas de connexion sans mot de passe, pas de création de compte client sans l'accord
  explicite du Product Owner.
- Les sessions : un cookie volé ne doit pas rester utilisable indéfiniment.

Le portail est interne à la banque, il n'y a pas d'inscription libre. L'admin crée les comptes
clients.

## 2. Authentification

- Mots de passe hachés en **bcrypt** (coût 10 en production, 4 dans les tests pour la vitesse).
  Le hash n'est jamais renvoyé à la vue.
- Le mot de passe n'est jamais réaffiché après une erreur : seul l'identifiant revient.
- **3 échecs consécutifs bloquent l'identifiant 5 minutes** (`loginThrottle`). Le blocage est par
  identifiant et non par IP : un attaquant peut bloquer un compte connu, c'est accepté pour un
  projet de cette taille.
- La session est **régénérée à la connexion** pour éviter la fixation de session.

## 3. Session et cookie

| Réglage       | Valeur                                     | Pourquoi                                      |
| ------------- | ------------------------------------------ | --------------------------------------------- |
| `httpOnly`    | `true`                                     | Inaccessible en JavaScript, limite le vol XSS |
| `sameSite`    | `lax`                                      | Le cookie ne part pas sur un POST inter-site  |
| `secure`      | `true` en production                       | Jamais envoyé en clair                        |
| `trust proxy` | `1` en production                          | Nécessaire derrière Apache pour `secure`      |
| Store         | `connect-pg-simple` en production          | Les sessions survivent à un redémarrage PM2   |
| Secret        | `SESSION_SECRET` obligatoire en production | Refus de démarrer si absent                   |

Le cookie dure la durée de la session navigateur par défaut d'`express-session` ; il n'y a pas de
« se souvenir de moi ».

## 4. CSRF

Il n'y a **pas de jeton anti-CSRF**. La protection repose sur `sameSite: 'lax'` : le cookie de
session n'est pas envoyé sur un POST venant d'un autre site, ce qui bloque les quatre formulaires
POST du portail (connexion, création et suppression de compte, déconnexion).

Limite connue : `lax` laisse passer les navigations GET de haut niveau. Nos GET ne modifient rien,
donc le risque résiduel est faible. Si le portail devait grossir, on ajouterait un jeton
(`csurf` ou équivalent) sur les formulaires.

## 5. Contrôle d'accès

- Un middleware `requireRole` garde chaque route par profil.
- Pour un client, le SIREN est **réimposé depuis la session** dans les quatre contrôleurs métier :
  modifier `?siren=` dans l'URL ne donne rien. Idem pour les exports et le détail d'une remise.
- L'admin n'a accès à aucune donnée métier, seulement à la gestion des comptes.
- Un client qui ouvre une URL du PO est redirigé vers son espace, pas vers une 403 : c'est un choix
  d'ergonomie, la protection reste côté serveur.

## 6. Injections

- **SQL** : Prisma pour le CRUD, et `Prisma.sql` / `Prisma.join` pour les trois `$queryRaw`
  (cumuls, `GROUP BY`, bornes de dates). Aucune valeur concaténée à la main.
- **XSS** : EJS échappe les `<%= %>` par défaut. Les données injectées en JavaScript passent par
  `textContent`, sauf quelques lignes du tableau des motifs construites en HTML mais sans donnée
  utilisateur.

## 7. En-têtes et fuites d'information

- `x-powered-by` désactivé.
- `X-Content-Type-Options: nosniff`.
- `X-Frame-Options: DENY`.
- Les erreurs 500 renvoient une page générique, sans stack trace.
- Les pages 404 et 500 proposent un retour vers l'accueil de l'espace courant.

## 8. Secrets et configuration

- `.env` n'est jamais commité (`.gitignore`), `.env.example` documente les variables.
- `SESSION_SECRET` doit faire 32 octets aléatoires ; l'application refuse de démarrer en
  production s'il manque.
- La base de production utilise un utilisateur PostgreSQL dédié, pas `postgres`.
- Le seed complet refuse de tourner si `NODE_ENV=production` : les mots de passe de démo ne partent
  pas en ligne. Le mode `--donnees-seules` ne crée aucun compte et refuse d'écraser des remises.
- En production, l'application tourne sous un utilisateur système sans `sudo`, avec une mémoire
  plafonnée ; le `.env` n'est lisible que par lui. Chromium (export PDF) est lancé avec
  `--no-sandbox` : il ne rend que nos propres gabarits.

## 9. Ce qu'on n'a pas fait (à assumer)

- Pas de HTTPS applicatif : c'est Apache et Let's Encrypt qui le portent, l'application ne voit que
  du HTTP derrière le proxy.
- Pas d'audit de sécurité ni de test de charge.
- Pas de politique de complexité de mot de passe au-delà de 8 caractères.
- Pas de journal d'audit des connexions (le throttle est en mémoire, il repart à zéro au
  redémarrage).
- Pas de double authentification.
