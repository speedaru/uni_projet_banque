# Comptes réels de production

Procédure pour créer les comptes admin, Product Owner et clients de démonstration sur la base de
production. À faire **après** les migrations (`npx prisma migrate deploy`). Le seed complet refuse
de tourner quand `NODE_ENV=production` ; pour des données fictives sans compte, voir
[`deploiement.md`](deploiement.md) §3.

Sur le serveur, la commande `banque-compte` lance le script avec le `.env` de production et demande
le mot de passe sans l'afficher.

## 1. Qui crée quoi

| Compte        | Créé par                        | Quand                              |
| ------------- | ------------------------------- | ---------------------------------- |
| Admin         | Product Owner                   | Une fois, avant l'ouverture        |
| Product Owner | Product Owner                   | Une fois, avant l'ouverture        |
| Clients       | Le PO via l'admin, ou ce script | Avant la démo, avec l'accord du PO |

Les mots de passe réels sont générés par le Product Owner et transmis hors du dépôt. Aucun mot de
passe de démonstration (`admin123`, etc.) ne doit rester actif en production.

## 2. Commandes

Depuis votre poste (`-t` est nécessaire pour la saisie du mot de passe) :

```bash
# Admin
ssh -t myserver_claude sudo banque-compte --login=admin-prod --role=admin

# Product Owner
ssh -t myserver_claude sudo banque-compte --login=po-prod --role=po

# Client de démonstration (SIREN présent dans les données fictives)
ssh -t myserver_claude sudo banque-compte --login=boutique-demo --role=client \
  --siren=123456789 --raison-sociale=Demo
```

La raison sociale n'est utilisée que si le SIREN n'existe pas encore ; évitez les espaces, qui sont
découpés par `ssh`. Le script refuse un login déjà pris, un rôle inconnu, un SIREN mal formé et un
mot de passe de moins de 8 caractères.

## 3. Vérifications après création

- [ ] Se connecter avec chaque compte sur le domaine HTTPS
- [ ] Vérifier que l'admin ne voit aucune donnée métier
- [ ] Vérifier qu'un client ne voit que son SIREN
- [ ] Noter les mots de passe dans le coffre du Product Owner, pas dans le dépôt

## 4. Anciens comptes de démo

Si le seed a déjà tourné sur une base qui devient de la production (cas d'une reprise), on peut
supprimer les comptes `admin`, `po` et `client` depuis Prisma Studio, puis recréer les comptes
réels avec ce script.
