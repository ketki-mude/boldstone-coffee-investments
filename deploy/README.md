# Going live on AWS Lightsail (Sydney)

Everything runs on one Lightsail server in Sydney, with Lightsail's managed Postgres next to it
and Cloudflare (free plan) in front.

| Part | Where | What it does |
|---|---|---|
| Caddy | server | HTTPS for the domain (certificates renew by themselves); sends visitors to the website and Stripe's payment messages to the API |
| Website | server | The shop, customer accounts and the admin (`/admin`) |
| API | server | Orders, payments, sign-in, stock, and the background jobs: daily subscription charges, hourly clean-up of unpaid checkouts |
| Redis | server | The queue for those background jobs |
| Postgres | Lightsail managed database | All the data, with automatic daily backups |

Rough cost: the 2 GB server plus the standard database, about US$27 a month. Check the
current prices in the Lightsail console. Cloudflare's free plan is enough.

The files in this folder:

| File | What it is |
|---|---|
| `docker-compose.yml` | The four services and how they connect |
| `Caddyfile` | The domain, HTTPS, and which paths go where |
| `.env.example` | Every setting the server needs. Copy it to `.env` **on the server** |
| `deploy.sh` | Puts the latest code live, in the right order |
| `server-setup.sh` | One-time setup of a new server |

---

## Before you start

- The domain is bought (boldstonecoffee.com) and added to a free Cloudflare account. Cloudflare
  gives you two nameservers; set them at the place the domain was bought. It can take a few hours.
- You can sign in to the Lightsail console (Moses's AWS account, or a user he adds for you).
- The code you want live is pushed to `main` on GitHub.

## 1. Create the server

Lightsail console → **Create instance**:

1. Region **Sydney (ap-southeast-2)**.
2. Platform **Linux/Unix** → **OS Only** → **Ubuntu 24.04 LTS**.
3. Plan: **2 GB** memory.
4. Name it `boldstone-server` → **Create instance**.

When it's running, open it:

- **Networking** → **Attach static IP** (create one). Write the IP down: the domain points at it.
- **Networking** → IPv4 firewall: keep SSH (22) and add **HTTP (80)** and **HTTPS (443)**.

## 2. Create the database

Lightsail console → **Databases** → **Create database**:

1. Region **Sydney**.
2. **PostgreSQL**, the newest version offered.
3. Plan: **Standard**, the smallest size.
4. Master database name: `boldstone`. Let Lightsail create the password and keep it in a password
   manager.
5. Name it `boldstone-db` → **Create database**.

Leave **Public mode** off: only Lightsail servers in Sydney can reach it.

When it's ready, **Connection details** shows the **Endpoint** and the password. You need both
in step 5.

## 3. Point the domain at the server (Cloudflare → DNS)

| Type | Name | Content | Proxy status |
|---|---|---|---|
| A | `@` | the static IP | **DNS only** (grey cloud) for now |
| CNAME | `www` | `boldstonecoffee.com` | **DNS only** for now |

Cloudflare → **SSL/TLS** → mode **Full (strict)**. Leave **Always Use HTTPS** off: Caddy
redirects to HTTPS itself, and it needs plain HTTP to renew certificates.

## 4. Set up the server

Lightsail console → your instance → **Connect using SSH** (opens a terminal in the browser).

If the GitHub repository is **private**, give the server read-only access first:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github -N "" -C boldstone-server
printf 'Host github.com\n  IdentityFile ~/.ssh/github\n' >> ~/.ssh/config
cat ~/.ssh/github.pub
```

Copy the line it prints into GitHub → the repository → **Settings → Deploy keys → Add deploy key**
(leave "Allow write access" off). Then use the SSH address below.

Get the code and run the setup:

```bash
sudo mkdir -p /opt/boldstone && sudo chown ubuntu:ubuntu /opt/boldstone
# Public repository:
git clone https://github.com/ketki-mude/boldstone-coffee-investments.git /opt/boldstone/app
# Private repository (after the deploy key above):
#   git clone git@github.com:ketki-mude/boldstone-coffee-investments.git /opt/boldstone/app
bash /opt/boldstone/app/deploy/server-setup.sh
```

It adds swap memory, installs Docker and turns on automatic security updates. Close the browser
terminal and connect again afterwards, so Docker works without `sudo`.

## 5. Fill in the settings

```bash
cd /opt/boldstone/app/deploy
cp .env.example .env
nano .env
```

| Setting | Where it comes from |
|---|---|
| `SITE_DOMAIN` | `boldstonecoffee.com` |
| `DATABASE_URL`, `MIGRATE_DATABASE_URL` | Replace `PASSWORD` and `ENDPOINT` in both lines with the database's password and endpoint (step 2) |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` | Stripe → Developers → API keys. Test keys until the bank account is ready |
| `STRIPE_WEBHOOK_SECRET` | Step 8. Leave empty for the first deploy |
| `GOOGLE_CLIENT_ID` | Google Cloud → APIs & Services → Credentials → your OAuth client |
| `SMTP_*`, `MAIL_FROM` | Your email provider. Empty: emails are only written to the log |
| `ALERT_EMAILS_ORDERS`, `ALERT_EMAILS_PAYMENTS` | Who gets staff alerts, comma-separated |

Save with Ctrl+O, Enter, then Ctrl+X. If a value contains `$`, write it as `$$`.

## 6. First deploy

```bash
./deploy.sh
```

The first run takes 5–10 minutes. It ends with `✓ Live: …`. Open `https://boldstonecoffee.com`.

Then, once:

```bash
# The first owner login. The password is shown once: give it to Moses.
docker compose run --rm api node dist-scripts/scripts/staff-add.js --name "Moses" --roles OWNER

# The catalogue. Either load the starting catalogue (the same data as on the laptop) …
docker compose run --rm api npx prisma db seed
# … or import PM's spreadsheet (copy it to the server first; --check tries it without saving):
docker compose run --rm -v ~/catalog.xlsx:/tmp/catalog.xlsx:ro api node dist-scripts/scripts/import-catalog.js /tmp/catalog.xlsx --check
docker compose run --rm -v ~/catalog.xlsx:/tmp/catalog.xlsx:ro api node dist-scripts/scripts/import-catalog.js /tmp/catalog.xlsx
```

Shop pages refresh from the database every minute, so new coffees appear by themselves.

## 7. Turn on Cloudflare

When `https://boldstonecoffee.com` works, set both DNS records to **Proxied** (orange cloud).
Check the site still loads.

## 8. Connect Stripe, Google and email

**Stripe** (Dashboard → Developers → Webhooks → **Add endpoint**):

- URL: `https://boldstonecoffee.com/api/v1/payments/webhooks/stripe`
- Events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`
- Copy the **Signing secret** (`whsec_…`) into `STRIPE_WEBHOOK_SECRET` in `.env`, then run
  `SKIP_PULL=1 ./deploy.sh`.

Do this once with test keys and again with live keys when the bank account is ready: live mode
has its own keys and its own webhook.

**Google sign-in** (Google Cloud → APIs & Services):

- **Clients** → your client → **Authorised JavaScript origins** → add `https://boldstonecoffee.com`.
- **Branding** → home page `https://boldstonecoffee.com`, privacy `…/privacy`, terms `…/terms`,
  authorised domain `boldstonecoffee.com`.

**Email**: fill in `SMTP_*` in `.env`, then `SKIP_PULL=1 ./deploy.sh`.

**Launch day**: set `ALLOW_INDEXING=true` in `.env` and run `SKIP_PULL=1 ./deploy.sh`, so search
engines can list the site.

---

## Everyday

Run these on the server, in `/opt/boldstone/app/deploy`.

| To | Run |
|---|---|
| Put the latest `main` live | `./deploy.sh` (or push to `main`, once automatic deploys are on) |
| Apply a changed setting in `.env` | `SKIP_PULL=1 ./deploy.sh` |
| See what's running | `docker compose ps` |
| Read the logs | `docker compose logs -f api` (or `web`, `caddy`) |
| Restart the API | `docker compose restart api` |
| Add a staff login | `docker compose run --rm api node dist-scripts/scripts/staff-add.js --name "Patrick" --roles ORDERS,VIEWER` |
| Run the background jobs by hand | `docker compose run --rm api node dist-scripts/scripts/run-maintenance.js` |

**Backups**: the database keeps daily backups for 7 days and can be restored to any point in
that time (Lightsail → Databases → your database → Snapshots & restore). Before a big change,
take a manual snapshot there too. For the server itself: instance → **Snapshots** → turn on
automatic snapshots.

**Going back to the previous version**: `git -C /opt/boldstone/app log --oneline -5`, then
`git -C /opt/boldstone/app checkout <commit>` and `SKIP_PULL=1 ./deploy.sh`. Database changes
aren't undone. Run `git -C /opt/boldstone/app checkout main` to follow `main` again.

## Deploy automatically from GitHub

Every push to `main` builds and tests the code in GitHub Actions (`.github/workflows/deploy.yml`).
To have it also go live:

1. On the server, make a login key for GitHub Actions:

   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/actions -N "" -C github-actions
   cat ~/.ssh/actions.pub >> ~/.ssh/authorized_keys
   cat ~/.ssh/actions
   ```

   The last command prints the private key. Copy it straight into GitHub (next step) and
   nowhere else.
2. On your laptop: `ssh-keyscan -t ed25519 <static-ip>` prints the server's fingerprint line.
3. GitHub → the repository → **Settings → Secrets and variables → Actions**:
   - Secrets: `DEPLOY_HOST` (the static IP), `DEPLOY_SSH_KEY` (step 1), `DEPLOY_KNOWN_HOSTS` (step 2).
   - Variables: `DEPLOY_ENABLED` = `true`.

GitHub's servers connect from changing addresses, so SSH (22) must stay open to all in the
Lightsail firewall. Only key logins work, no passwords.

## If something goes wrong

| Problem | What to do |
|---|---|
| `deploy.sh` stops at "Building the website" with a fetch error | The API isn't running: `docker compose logs api` |
| The API can't connect to the database, with a certificate error | In `DATABASE_URL`, replace `sslmode=verify-full&sslrootcert=/etc/ssl/certs/rds-global-bundle.pem` with `sslmode=no-verify` (still encrypted), run `SKIP_PULL=1 ./deploy.sh`, and tell the developer |
| No HTTPS certificate | The domain must point at the static IP with the grey cloud (step 3). See `docker compose logs caddy` |
| Payments stay "Waiting for payment" | The Stripe webhook (step 8): check its URL and that `STRIPE_WEBHOOK_SECRET` matches |

## Switching off Vercel

Once the Lightsail site works: Vercel → the project → **Settings** → **General** → **Delete
Project**. That stops Vercel building on every push. You can also remove Vercel's app from
GitHub → your profile → **Settings → Applications**.
