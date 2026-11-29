# Comptes réels de production

Procédure pour créer les comptes admin, Product Owner et clients de démonstration sur la base de
production. À faire **après** les migrations (`npx prisma migrate deploy`) et **sans** lancer le
seed, qui refuse de tourner quand `NODE_ENV=production`.

Le script cible la base de `DATABASE_URL`. Vérifiez donc bien le `.env` du serveur avant de le
lancer, et pas votre `.env` local.

## 1. Qui crée quoi

| Compte        | Créé par                        | Quand                              |
| ------------- | ------------------------------- | ---------------------------------- |
| Admin         | Product Owner                   | Une fois, avant l'ouverture        |
| Product Owner | Product Owner                   | Une fois, avant l'ouverture        |
| Clients       | Le PO via l'admin, ou ce script | Avant la démo, avec l'accord du PO |

Les mots de passe réels sont générés par le Product Owner et transmis hors du dépôt. Aucun mot de
passe de démonstration (`admin123`, etc.) ne doit rester actif en production.

## 2. Commandes

```bash
# Admin
npm run compte:creer -- --login=admin-prod --role=admin

# Product Owner
npm run compte:creer -- --login=po-prod --role=po

# Client de démonstration
npm run compte:creer -- --login=boutique-demo --role=client \
  --siren=123456789 --raison-sociale="Boutique Démo"
```

Le mot de passe est demandé à l'invite. Il peut aussi être passé en `--password=...` (attention à
l'historique du shell). Le script refuse un login déjà pris, un rôle inconnu, un SIREN mal formé et
un mot de passe de moins de 8 caractères.

## 3. Vérifications après création

- [ ] Se connecter avec chaque compte sur le domaine HTTPS
- [ ] Vérifier que l'admin ne voit aucune donnée métier
- [ ] Vérifier qu'un client ne voit que son SIREN
- [ ] Noter les mots de passe dans le coffre du Product Owner, pas dans le dépôt

## 4. Anciens comptes de démo

Si le seed a déjà tourné sur une base qui devient de la production (cas d'une reprise), on peut
supprimer les comptes `admin`, `po` et `client` depuis Prisma Studio, puis recréer les comptes
réels avec ce script.
