# Mughal Optical backend guidance

Read this file before backend work. Read `README.md` for setup and command details.
Keep both files current when the structure or commands change.

- Stack: Express 5, TypeScript, Sequelize 6, sequelize-cli and MySQL (`mysql2`).
- Admin authentication plus dashboard product/category/branch, order,
  appointment, customer-summary and overview APIs/models/migrations are
  implemented, as are public storefront, checkout, and appointment APIs.
- The frontend is maintained separately at
  https://github.com/avicenna-enterprise/mughaloptical and lives in `frontend/`
  in the combined local workspace.
- `src/app.ts` creates the app; `src/server.ts` verifies DB connectivity, listens
  on port 4000 by default and handles shutdown.
- Use `src/routes/`, `src/controllers/`, `src/services/`, `src/models/`,
  `src/validators/`, and `src/middleware/` for their respective responsibilities.
- Request flow: route, validation/middleware, controller, service, model/database.
- `src/routes/auth.ts` and related auth files implement first-party admin
  login/refresh/logout/password-reset/profile flows. No public admin signup exists.
- `src/routes/admin-catalog.ts` exposes Bearer-protected dashboard APIs for
  products, categories, branches, order/appointment status management,
  order-derived customer summaries and dashboard metrics.
- `src/routes/storefront.ts` exposes public catalog/branch reads and customer
  order/appointment creation. Keep price calculation server-side and never expose
  customer records through public read routes.
- `config/env.cjs` loads and validates environment variables. `config/database.cjs`
  is shared by the app and CLI. Never duplicate connection settings or commit `.env`.
- App code is TypeScript; shared CLI config is CommonJS. Migrations/seeders use
  sequelize-cli's JavaScript `up`/`down` format under `database/`.
- Use migrations for every schema change; never use `sequelize.sync()`.
  Create models in TypeScript instead of generating JavaScript models with the CLI.
- Catalog migrations initialize the two existing eyewear categories and two store
  branches; product rows are managed from the authenticated dashboard.
- Orders and appointments use admin operational tables. Do not seed the former
  local UI's demo orders/appointments as real transactions. Website-created
  appointment requests include the customer's email via a forward-only migration.
- MySQL is the only configured engine. PostgreSQL needs a driver, configuration
  changes, compatibility review and separate data transfer.
- Migration and seed histories use `SequelizeMeta` and `SequelizeData`.
- Run npm commands from this repository's root; environment loading depends on it.
- Commands: `npm ci`, `npm run dev`, `npm run build`, `npm start`,
  `npm run db:check`, `npm run db:create`, `npm run db:migrate`,
  `npm run db:migrate:status`, `npm run db:migrate:undo`, `npm run db:seed`.
- Generate files with `npm run db:migration:create -- --name change-name` or
  `npm run db:seed:create -- --name seed-name`; review before execution.
- Verify code with `npm run typecheck`, `npm run lint`, `npm run format:check`
  and `npm test`. Tests use simulated HTTP requests, not a live database.
- Use `NODE_ENV=test` / CLI `--env test` and `DB_TEST_DATABASE` for test DB work.
  Verify the target before migrations or rollbacks that change database contents.
- Keep error handling centralized; never return internal errors or credentials.
- Pin dependencies and update the npm lockfile with package changes. Recheck
  dependency audit results rather than assuming initial findings are unchanged.
