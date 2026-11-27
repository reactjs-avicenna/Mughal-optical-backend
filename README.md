# Mughal Optical backend

Express 5, TypeScript, Sequelize 6, sequelize-cli and MySQL. No business endpoints,
models, tables or seed data have been added yet.

## Setup

Use the Node.js LTS version in `.nvmrc` when available. The foundation also supports
Node.js 22.13 or newer. Run all commands below from this backend repository's root
(`backend/` in the combined local workspace).

```sh
npm ci
```

Copy `.env.example` to `.env` and set the MySQL username, password and database
names. In PowerShell:

```powershell
Copy-Item .env.example .env
```

Start your MySQL server, then run:

```sh
npm run db:create
npm run db:check
npm run dev
```

The default server address is `http://127.0.0.1:4000`. Startup verifies the MySQL
connection before listening. Every route currently returns JSON 404 because APIs
will be added after their requirements are defined. Nothing automatically runs
migrations, seeds data, or synchronizes models at startup.

## Organization

- `src/app.ts`: Express middleware setup, separate from server startup.
- `src/server.ts`: MySQL connectivity, HTTP listener and graceful shutdown.
- `src/routes/`: Future endpoint registration.
- `src/controllers/`: HTTP request and response handling.
- `src/services/`: Business operations and transaction boundaries.
- `src/models/`: TypeScript Sequelize models and relationships.
- `src/validators/`: Future request validation using Zod.
- `src/middleware/`: Shared request handling and errors.
- `src/config/`: Application database instance and logging.
- `config/env.cjs`: Shared environment loading and validation.
- `config/database.cjs`: Single database configuration for the app and CLI.
- `database/migrations/`: Schema changes, with `up` and `down` functions.
- `database/seeders/`: Explicit seed data operations.
- `scripts/`: Database connectivity command.
- `tests/`: Foundation tests that do not need a live database.

Application code is TypeScript. Shared CLI configuration is CommonJS, and CLI
generated migrations and seeders are JavaScript, matching sequelize-cli's native
format without requiring a custom migration runner. TypeScript copies the shared
configuration into `dist/` during the build.

## Database workflow

```sh
npm run db:migration:create -- --name describe-schema-change
npm run db:migrate
npm run db:migrate:status
npm run db:migrate:undo
npm run db:seed:create -- --name describe-seed-data
npm run db:seed
npm run db:seed:undo -- --seed SEED_FILE_NAME.js
```

Review and implement generated files before running them. Rollback and seed undo
change database contents; use them intentionally. Applied migrations are tracked
in `SequelizeMeta`, and applied seeders in `SequelizeData`.

Use `NODE_ENV=test` or CLI `--env test` for the separate `DB_TEST_DATABASE`.
Database settings and credentials are shared through `.env`; never commit it.
Only MySQL is enabled and installed today. A future PostgreSQL switch requires
adding its driver, updating configuration, reviewing database-specific schema
behavior, and transferring existing data.

Model changes must have corresponding migrations; do not use `sequelize.sync()`
to modify the schema. Define models in TypeScript directly rather than using
`sequelize-cli model:generate`, which generates JavaScript model scaffolding.

## Verification and production

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm start
```

`sequelize-cli` is a runtime dependency so deployment environments can run
explicit migrations even when development dependencies are omitted. Compile the
application before installing production-only dependencies. Run `npm start` from
`backend/` so the same `.env` location is used in development and production.

For deployment, configure `NODE_ENV=production`, database credentials, `HOST`
(for example `0.0.0.0` in a container), and the exact `FRONTEND_ORIGIN`. Configure
Express proxy trust deliberately if deploying behind a proxy before relying on
IP-based rate limits. The frontend has not yet been connected to backend APIs.
