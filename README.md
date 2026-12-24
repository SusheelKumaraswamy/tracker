# Protein and SDET Tracker

## BMI guidance

The Protein Tracker shows general, built-in wellness guidance for adult BMI
categories. No AI service is needed. BMI is a screening measure, not a diagnosis.

## Deploy to Vercel

The Vercel deployment uses a serverless API and a hosted PostgreSQL database.
It does not use the Docker or local database automatically.

1. Install the [Neon integration](https://vercel.com/marketplace/neon), create
   a database, and connect it to the project. Select the Production environment,
   keep credentials sensitive, and leave the connection name empty so the
   integration provides `DATABASE_URL`.
2. In Vercel's project environment variables, set `APP_ORIGIN` for Production
   to the exact public HTTPS origin, for example `https://example.vercel.app`
   (without a trailing slash). It must match the browser's address.
3. Deploy the project with its Vercel API files. The first request initializes
   the database schema. Check `/api/auth/session` on that origin: without a
   login, it should return `{"authenticated":false}`.

Do not share or commit database credentials. Preview URLs and other domains
need separate matching `APP_ORIGIN` configuration and isolated databases; the
single production origin above does not automatically support them. The
database role needs permission to create and modify tables. Use a dedicated
database for this deployment, not one concurrently used by another app
instance that runs database initialization. Open signup is enabled: review
abuse prevention, backups, access controls, and hosting security before
sharing the application publicly.

## Run with Docker

Install Docker with the Compose plugin and start its daemon. Then, from the
project directory:

1. Copy the example configuration: `cp .env.docker.example .env.docker.local`.
2. Generate a password with `openssl rand -hex 32`, and replace the example
   `POSTGRES_PASSWORD` in `.env.docker.local` with that value. Keep the file
   private. Use hexadecimal characters so the password is safe in the database
   connection URL. Do not send it in chat or commit it.
3. Run `docker compose --env-file .env.docker.local up --build -d`.
4. Open `http://localhost:8080` and create an account or sign in.

The web server and API share one origin; PostgreSQL and the API are not
published to the host. Database data persists in the `tracker-db` Docker
volume. Stop the containers with `docker compose --env-file .env.docker.local
down`; do not add `-v` unless you intend to delete that database. Use the same
configuration file when restarting. Changing `POSTGRES_PASSWORD` in the file
does not change the password of an already initialized PostgreSQL volume.

The Docker volume starts as a **new database** and does not automatically
include data from a previously configured local PostgreSQL database. Back up
the existing database and restore it into the Docker database before relying
on the containerized copy. Test the restore and keep the original backup.

To reset a user's password in the running Docker deployment, run
`docker compose --env-file .env.docker.local exec api npm run setup-login -- --reset`
and enter the existing username and new password in the terminal.

For a public deployment, put a trusted HTTPS reverse proxy in front of the
localhost-only port and set `APP_ORIGIN` in `.env.docker.local` to the exact
public HTTPS origin, then recreate the containers. Do not publish PostgreSQL
or the API directly. Signup is open to anyone who can reach the app; review
abuse prevention, backups, access controls, and hosting security before going
online. Keep one API instance during startup and database migration.

## Database setup

The app can save protein logs, BMI measurements, study progress, notes, timer
preferences, and settings in PostgreSQL. You need to supply a PostgreSQL
database; the project does not create a cloud database or hosting account.
The database user needs permission to create and update the tracker and login tables.

1. Install Node.js and the project dependencies with `npm install`.
2. Set `DATABASE_URL` privately in the shell that will run the backend, using
   the connection URL supplied by your database provider. Alternatively, set it
   in the ignored `.env.local` file in the project directory; the backend and
   login setup command load it automatically. Shell environment variables take
   precedence. Do not put credentials in frontend code, source control, or
   chat. For remote databases, follow your provider's TLS and
   certificate-verification instructions.
3. Run `npm run server` in that shell, and `npm run dev` in another terminal.
   Open `http://localhost:5173`, choose **Create account**, and enter a username
   using letters, numbers, periods, underscores, or hyphens and a password of
   at least 12 characters. Anyone who can reach the app can create an account.
   Each account has its own private tracker data. Existing account data stays
   with its existing account when the database is upgraded. The home screen
   greets you by username based on your device's local time. Sign out from the
   button at the top of the app. If Vite uses another local port or hostname,
   set `APP_ORIGIN` to that exact origin in the backend shell and restart it.
   For `npm run preview`, use its local origin as `APP_ORIGIN`.

The backend creates the tables if needed. Passwords are stored as salted
scrypt hashes, and sessions expire after eight hours. Five unsuccessful login
attempts block further attempts for up to 15 minutes. To reset the account
from a trusted terminal, run `npm run setup-login -- --reset` with
`DATABASE_URL` set, and enter the username whose password you want to reset;
this signs out that account's sessions. The `npm run setup-login` command can
also create an account from a trusted terminal instead of using signup in the
app.

The app shows saving status and warns
if a save fails or another tab changes the data. Use the existing JSON export
before reloading if you need to keep unsaved edits. If the database is
unavailable after sign-in, **Continue without saving** opens the app temporarily;
those edits are lost on reload. Login itself requires the database. Example
protein logs and study totals are no longer seeded as real data.

**Hosting:** the API listens only on loopback by default. Before going online, serve the
app and API through a trusted HTTPS reverse proxy on the same origin and set
`APP_ORIGIN` to that exact HTTPS origin. Do not expose an unsecured backend or
database, and protect database credentials and backups. Static app files are
not private, but the tracker API requires a valid session. Review the hosting
provider's security controls before storing sensitive data. No live PostgreSQL
server or cloud host is configured by these changes.

Run the tests with `node --test src/*.test.js server/*.test.js`.

### Restarting the local database on this Mac

The private local PostgreSQL database and backend do not start automatically
after a restart. To start them again, run:

```bash
/opt/homebrew/opt/postgresql@17/bin/pg_ctl \
  -D "$HOME/.protein-sdet-tracker/data" \
  -l "$HOME/.protein-sdet-tracker/postgres.log" \
  -o "-c listen_addresses= -c unix_socket_directories=$HOME/.protein-sdet-tracker/socket" start
cd /Users/ssk756/protein-sdet-tracker
npm run server
```

In another terminal, run `npm run dev` if the frontend is not already running.
This database is stored on this Mac; it does not yet sync to other devices.

## React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
