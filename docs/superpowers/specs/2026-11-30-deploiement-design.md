# Production deployment on the shared VPS

## Intent

Put the portal online over HTTPS with a domain name (course deliverable, due 15/12/2026), with
fictional data so the live demo has something to show, without disturbing the other services on
the server.

**Not goals:** real banking data, CI/CD, monitoring, high availability.
**Failure, even if the portal works:** an existing site or service broken or starved of memory, or a
demo password or secret exposed.

## Server facts (read-only check, 30/11)

Ubuntu 22.04, 1 vCPU, 957 MB RAM, 12 GB free. Apache serves `boggle` (:80, default site) and
`taj_mahal` (:8080). System Node 18. PostgreSQL 14. `ufw` denies incoming by default.
Public IP `172.233.249.238`. SSH: `ssh myserver_claude` (passwordless sudo).

## Approaches

| Topic           | Options                                                                                             | Choice                                         |
| --------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Reverse proxy   | **Apache** (already installed) / Nginx (as in the docs, but means moving existing sites)            | Apache                                         |
| Code transfer   | **Archive of `main` over SSH** (no GitHub credential on the server) / `git clone` with a deploy key | Archive                                        |
| Process manager | **PM2** (team's documented choice) / plain systemd unit                                             | PM2, memory-capped through its systemd service |
| Fictional data  | **Flag on `prisma/seed.ts`** (one source of data) / separate script (duplicates the generator)      | Flag                                           |

## Design

`browser → Apache :443 → app :3000 (PM2, user banque) → PostgreSQL 14`

- **Isolation:** dedicated `banque` system user without sudo, code in `/srv/banque`, own Node 24
  (system Node untouched).
- **Memory:** 2 GB swap file; cap of about 600 MB on the PM2 service, so Chromium (PDF export) is
  what gets killed and restarted under pressure, not the other services.
- **Database:** new role and database `projet_banque`, generated password. No PostgreSQL restart.
- **Config:** `.env` on the server only, mode 600, generated `SESSION_SECRET`,
  `NODE_ENV=production`.
- **Install:** `npm ci` (full: the build and account script need dev dependencies),
  `prisma generate`, `build`, `prisma migrate deploy`.
- **Domain:** free DuckDNS name pointing at the public IP (created by the owner).
- **HTTPS:** new Apache site matching only that name, loaded after `boggle` so `boggle` stays the
  default. Proxy sets `X-Forwarded-Proto: https`. Certbot, registered without email, automatic
  renewal, HTTP redirected to HTTPS. Port 443 is already open in `ufw` (done 30/11).
- **Disruption:** one brief Apache restart (approved). Config backup in `/root/backup-banque-*`.
- **Accounts:** the owner runs `npm run compte:creer` on the server and types the passwords. The
  demo client uses SIREN `123456789` so it sees the fictional data.

### Code change: fictional data without demo accounts

`npm run demo:donnees` runs `prisma/seed.ts --donnees-seules`:

- loads the companies, reasons and remises/transactions/unpaid, and **creates no account**;
- is the only way the seed may run with `NODE_ENV=production`;
- in production, **refuses if any remise already exists**, because the generator deletes the
  business data before loading.

The plain seed keeps its current behaviour. Dates are relative to the day of loading, so load close
to the demo.

## Checks

HTTPS valid and HTTP redirected; session cookie `Secure`; session survives `pm2 restart`; app back
after a service restart; PDF export works within the memory cap; `boggle` and `taj_mahal` respond as
before; `certbot renew --dry-run` passes.

CT-M-08 stays a manual test for the team to run and record.

## Documentation

`docs/deploiement.md`, README deployment section and `demo:donnees` script, and updates to
`docs/production-comptes.md`, `docs/todo.md`, `docs/securite.md` and `scope-and-stack` (Apache
instead of Nginx). On a feature branch.

## Left to the builder

Exact Node 24 install method, file names, memory figures after measurement, test layout.
