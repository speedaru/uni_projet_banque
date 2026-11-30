# Déploiement en production

Le portail est en ligne sur **https://portail-monetique.duckdns.org** depuis le 30/11/2026.

## 1. Architecture

```
navigateur → Apache :443 (HTTPS) → Node :3000 (PM2, utilisateur « banque ») → PostgreSQL 14
```

Le serveur est un VPS **partagé** avec d'autres services (Ubuntu 22.04, 1 processeur, 1 Go de
mémoire). Tout a été ajouté à côté de l'existant : on ne touche ni aux autres sites Apache, ni au
Node du système, ni aux autres services.

| Élément           | Emplacement ou valeur                                                           |
| ----------------- | ------------------------------------------------------------------------------- |
| Accès             | `ssh myserver_claude` (alias SSH du propriétaire, à adapter), avec `sudo`       |
| Code et `.env`    | `/srv/banque/app` (utilisateur `banque`, sans `sudo`)                           |
| Node 24           | `/opt/node24` (le Node 18 du système reste en place)                            |
| Base              | `projet_banque`, rôle PostgreSQL `banque`                                       |
| Processus         | PM2 (`ecosystem.config.js`), service systemd `pm2-banque`                       |
| Limites mémoire   | `/etc/systemd/system/pm2-banque.service.d/memoire.conf`                         |
| Fichier d'échange | `/swapfile`, 2 Go, déclaré dans `/etc/fstab`                                    |
| Sites Apache      | `portail-banque.conf` et `portail-banque-le-ssl.conf` (créé par Certbot)        |
| Certificat        | Let's Encrypt, sans adresse e-mail, renouvelé automatiquement (`certbot.timer`) |
| Domaine           | DuckDNS, `portail-monetique` → `172.233.249.238`                                |
| Pare-feu          | `ufw` : ports 80 et 443 ouverts ; le port 3000 reste fermé à Internet           |

Apache remplace le Nginx prévu au départ : il servait déjà d'autres sites sur ce serveur.

## 2. Mettre à jour l'application

Depuis la racine du dépôt local, sur la branche à déployer (`main`) :

```bash
# 1. Retirer l'ancien code (le .env et node_modules sont conservés)
ssh myserver_claude 'sudo -u banque sh -c "cd /srv/banque/app && rm -rf src prisma views public dist"'

# 2. Copier le nouveau (aucun accès à GitHub n'est nécessaire sur le serveur)
tar -czf - --exclude=src/generated src prisma public views package.json package-lock.json \
  tsconfig.json prisma.config.ts ecosystem.config.js |
  ssh myserver_claude 'sudo -u banque tar -xzf - -C /srv/banque/app --no-same-owner'

# 3. Installer, compiler, migrer, redémarrer
ssh myserver_claude 'sudo -u banque -H bash -c "
  set -e
  export PATH=/opt/node24/bin:\$PATH
  cd /srv/banque/app
  npm ci
  npx prisma generate
  npm run build
  npx prisma migrate deploy
  pm2 restart banque
"'
```

- `npm ci` **sans** `--omit=dev` : la compilation et la création de comptes utilisent des
  dépendances de développement.
- Les avertissements `install-scripts` de npm 11 sont attendus. Ne passez pas à npm 12 sans
  autoriser ces scripts : Prisma, bcrypt et Puppeteer en ont besoin.

## 3. Comptes et données

- **Comptes réels** : voir [`production-comptes.md`](production-comptes.md).
- **Données fictives** : chargées avec `npm run demo:donnees` (aucun compte créé). La commande
  refuse de tourner si des remises existent déjà.
- Les dates sont calculées au moment du chargement (5 mois jusqu'à ce jour-là). Pour les
  rafraîchir, il faut d'abord vider les données, ce qui **efface toutes les remises** :

```bash
sudo -u postgres psql -d projet_banque -c 'TRUNCATE "Impaye", "Transaction", "Remise" CASCADE;'
sudo -u banque -H sh -c 'cd /srv/banque/app && PATH=/opt/node24/bin:$PATH npm run demo:donnees'
```

## 4. Surveiller

```bash
systemctl status pm2-banque
sudo -u banque -H env PATH=/opt/node24/bin:/usr/bin:/bin pm2 logs banque --lines 50
cat /sys/fs/cgroup/system.slice/pm2-banque.service/memory.events   # oom_kill doit rester à 0
sudo tail /var/log/apache2/portail-banque_error.log
sudo certbot renew --dry-run
```

**Mémoire** : après un export PDF, Chromium reste ouvert et le service occupe environ 470 Mo, pour
un seuil de ralentissement à 500 Mo et un maximum à 600 Mo. En cas de lenteur persistante des
exports, `sudo systemctl restart pm2-banque` libère la mémoire (les sessions sont conservées).

## 5. Installation initiale (pour refaire le serveur)

1. Fichier d'échange de 2 Go dans `/swapfile`, ajouté à `/etc/fstab`.
2. Utilisateur système : `useradd --system --create-home --home-dir /srv/banque --shell /bin/bash banque`,
   puis `chmod 750 /srv/banque`.
3. Node 24 : archive officielle `linux-x64` (somme SHA-256 vérifiée) extraite dans `/opt/node24`,
   puis `npm install -g pm2` avec ce Node.
4. Paquets : `fonts-liberation libgbm1 libx11-xcb1 libxshmfence1 certbot python3-certbot-apache`
   (les autres bibliothèques de Chromium étaient déjà présentes ; sur un serveur vierge, il en faut
   davantage).
5. Base : `CREATE ROLE banque LOGIN PASSWORD '…'; CREATE DATABASE projet_banque OWNER banque;`
6. `/srv/banque/app/.env`, mode 600 : `DATABASE_URL`, `SESSION_SECRET` (32 octets aléatoires),
   `PORT=3000`, `NODE_ENV=production`.
7. Copier le code et lancer les commandes du §2 (sans le `pm2 restart`), puis
   `npm run demo:donnees`.
8. En tant que `banque` : `pm2 start ecosystem.config.js && pm2 save`. En `root` :
   `pm2 startup systemd -u banque --hp /srv/banque`.
9. Fichier `memoire.conf` du service : `MemoryHigh=500M`, `MemoryMax=600M`, `OOMPolicy=continue`,
   `OOMScoreAdjust=500`, puis `systemctl daemon-reload` et redémarrage du service.
10. Apache : site `portail-banque.conf` ci-dessous, puis `a2enmod proxy proxy_http headers ssl`,
    `a2ensite portail-banque`, `apache2ctl configtest`, `systemctl restart apache2`.
11. HTTPS : `ufw allow 443/tcp`, puis
    `certbot --apache -d portail-monetique.duckdns.org --register-unsafely-without-email --agree-tos --redirect`.
12. Script `/usr/local/bin/banque-compte` (ci-dessous, mode 755).

```apache
<VirtualHost *:80>
    ServerName portail-monetique.duckdns.org

    ProxyPreserveHost On
    # L'application doit savoir si le visiteur est en HTTPS (cookie de session « secure »)
    RequestHeader set X-Forwarded-Proto expr=%{REQUEST_SCHEME}
    ProxyPass /.well-known/acme-challenge/ !
    ProxyPass / http://127.0.0.1:3000/
    ProxyPassReverse / http://127.0.0.1:3000/

    ErrorLog ${APACHE_LOG_DIR}/portail-banque_error.log
    CustomLog ${APACHE_LOG_DIR}/portail-banque_access.log combined
</VirtualHost>
```

```sh
#!/bin/sh
# Création d'un compte réel du portail : sudo banque-compte --login=... --role=admin|po|client
# Le mot de passe est saisi sans affichage et transmis sur l'entrée standard.
set -e
printf 'Mot de passe (8 caractères minimum, saisie masquée) : '
trap 'stty echo' EXIT INT TERM
stty -echo
read -r mdp
stty echo
echo
printf '%s\n' "$mdp" | sudo -u banque -H sh -c \
  'cd /srv/banque/app && PATH=/opt/node24/bin:$PATH exec npm run --silent compte:creer -- "$@"' sh "$@" |
  sed 's/.*caractères minimum) : //'
```

## 6. Retirer le portail

Procédure non testée. Dans cet ordre, sans toucher aux autres services (le fichier d'échange peut
rester) :

```bash
sudo a2dissite portail-banque portail-banque-le-ssl && sudo systemctl reload apache2
sudo certbot delete --cert-name portail-monetique.duckdns.org
sudo systemctl disable --now pm2-banque
sudo rm -r /etc/systemd/system/pm2-banque.service /etc/systemd/system/pm2-banque.service.d
sudo systemctl daemon-reload
sudo -u postgres psql -c 'DROP DATABASE projet_banque;' -c 'DROP ROLE banque;'
sudo userdel --remove banque
sudo rm -r /opt/node24 /usr/local/bin/banque-compte
sudo ufw delete allow 443/tcp   # seulement si aucun autre site n'utilise HTTPS
```

Les configurations d'origine d'Apache, de `ufw` et de `fstab` sont dans `/root/backup-banque-*`.
