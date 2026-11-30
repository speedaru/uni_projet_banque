# Production Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run the portal at `https://portail-monetique.duckdns.org` on the shared VPS, with fictional data.

**Architecture:** Apache :443 → Node app on :3000 (PM2, system user `banque`) → PostgreSQL 14. Everything is added next to the existing services.

**Tech Stack:** Ubuntu 22.04, Apache 2.4, Certbot, Node 24, PM2, PostgreSQL 14.

**Spec:** `docs/superpowers/specs/2026-11-30-deploiement-design.md`

## Global Constraints

- `ssh myserver_claude`; never change `boggle`, `taj_mahal`, system Node, SSH or other services.
- `NEEDRESTART_MODE=l` on every apt call; simulate first and stop if anything would be removed or upgraded.
- No secret printed, committed or passed as a command argument.
- Certbot without email. One Apache restart.
- Feature branch `deploiement-production`; no commit or push without the owner's request.

## Review Focus

1. Data load run twice in production → refuses, data intact (Task 1 test).
2. Mistyped seed flag → refuses instead of creating demo accounts (Task 1 test).
3. PDF export under the memory cap → PDF returned, other services alive (Task 4).
4. Reboot or service restart → app back without a manual step (Task 4).
5. Request to `boggle` by IP after the new site → still `boggle` (Task 5).

---

### Task 1: Data-only seed mode

**Files:** Create `prisma/seedMode.ts`, `tests/seed.test.ts`; modify `prisma/seed.ts`, `package.json`.

**Interfaces:** Produces `resolveSeedMode(args: string[], nodeEnv: string | undefined, remiseCount: number): { avecComptes: boolean }` (throws `Error` on refusal) and `npm run demo:donnees` = `tsx prisma/seed.ts --donnees-seules`.

- [ ] Write failing tests:
  - `([], undefined, 50)` → `{ avecComptes: true }`
  - `(['--donnees-seules'], 'production', 0)` → `{ avecComptes: false }`
  - `([], 'production', 0)` → throws `/jamais.*production/`
  - `(['--donnees-seules'], 'production', 1)` → throws `/remises existent déjà/`
  - `(['--donnees-seule'], undefined, 0)` → throws `/Argument inconnu/`
- [ ] `npx jest tests/seed.test.ts` → FAIL (module missing).
- [ ] Implement; call it first in `main()` with `prisma.remise.count()`; skip `seedAccounts()` and the password log when `avecComptes` is false.
- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit` → pass.

### Task 2: Server prerequisites

- [ ] Baseline: HTTP status of `boggle` (:80) and `taj_mahal` (:8080), list of running services. Back up `/etc/fstab`.
- [ ] 2 GB `/swapfile`, persisted in `fstab`.
- [ ] System user `banque`, home `/srv/banque` mode 750, no sudo.
- [ ] Node 24 official tarball, SHA256 verified, in `/opt/node24`; `pm2` installed under it.
- [ ] Chromium system libraries and `fonts-liberation` with `--no-install-recommends`.
- [ ] Verify: `/opt/node24/bin/node -v` → v24; `node -v` → still v18; `swapon --show` lists `/swapfile`.

### Task 3: Database and application

**Consumes:** `demo:donnees` (Task 1).

- [ ] Ecosystem file `ecosystem.config.js` (repo root): name `banque`, script `dist/server.js`, `cwd: __dirname`, `max_memory_restart: '400M'`. `npm run lint` passes.
- [ ] Role and database `projet_banque` owned by role `banque`, password generated on the server, sent to `psql` on stdin.
- [ ] `/srv/banque/app/.env` mode 600: `DATABASE_URL`, `SESSION_SECRET` (32 random bytes), `PORT=3000`, `NODE_ENV=production`.
- [ ] Copy `src prisma public views package.json package-lock.json tsconfig.json prisma.config.ts ecosystem.config.js` over SSH.
- [ ] As `banque`: `npm ci`, `npx prisma generate`, `npm run build`, `npx prisma migrate deploy`, `npm run demo:donnees`.
- [ ] Verify: remise count > 0, `Utilisateur` count = 0, second `demo:donnees` refuses.

### Task 4: Process management

- [ ] `pm2 start ecosystem.config.js`, `pm2 save`, `pm2 startup systemd -u banque --hp /srv/banque`.
- [ ] Drop-in for `pm2-banque.service`: `MemoryHigh=500M`, `MemoryMax=600M`, `OOMPolicy=continue`, `OOMScoreAdjust=500`.
- [ ] Verify: `curl -H 'X-Forwarded-Proto: https' http://127.0.0.1:3000/connexion` → 200; `systemctl restart pm2-banque` → 200 again; service enabled; effective `MemoryMax` shown by `systemctl show`.

### Task 5: Apache and HTTPS

- [ ] `/etc/apache2/sites-available/portail-banque.conf`: `*:80`, `ServerName portail-monetique.duckdns.org`, `ProxyPreserveHost On`, proxy to `http://127.0.0.1:3000/` excluding `/.well-known/acme-challenge/`, `RequestHeader set X-Forwarded-Proto expr=%{REQUEST_SCHEME}`.
- [ ] Install `certbot python3-certbot-apache`; `a2enmod proxy proxy_http headers ssl`; `a2ensite`; `apache2ctl configtest`; restart.
- [ ] `certbot --apache -d portail-monetique.duckdns.org --register-unsafely-without-email --agree-tos --redirect --non-interactive`.
- [ ] Verify from this PC: HTTP → 301 to HTTPS; `/connexion` → 200 with valid certificate; `boggle` and `taj_mahal` match the baseline; `certbot renew --dry-run` succeeds.

### Task 6: End-to-end check and accounts

- [ ] Temporary PO and client accounts with random passwords: log in over HTTPS, cookie `Secure; HttpOnly; SameSite=Lax`, session survives `pm2 restart`, PDF export returns `%PDF`, service memory peak recorded.
- [ ] Delete the temporary accounts and their sessions; `Utilisateur` count back to 0.
- [ ] Wrapper `/usr/local/bin/banque-compte` running `compte:creer` as `banque`; give the owner the three commands.

### Task 7: Documentation

- [ ] Create `docs/deploiement.md` (install, update, rollback/removal, checks).
- [ ] Update `README.md`, `docs/production-comptes.md`, `docs/todo.md`, `docs/securite.md`, `docs/scope-and-stack*.md`, `docs/cahier-de-tests.md` (what was really verified; CT-M-08 stays open).
- [ ] `npx prettier --check .` and `npm test` pass.
