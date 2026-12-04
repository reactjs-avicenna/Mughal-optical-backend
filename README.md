# Mughal Optical backend

Express 5, TypeScript, Sequelize 6, sequelize-cli and MySQL. Admin authentication
and dashboard product, category, branch, order, appointment, customer and summary
APIs are implemented, together with public storefront, checkout, and appointment APIs.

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

### Admin authentication bootstrap

Copy a strong, unique admin password (minimum 12 characters) into
`BOOTSTRAP_ADMIN_PASSWORD` in `.env`. Never use the weak temporary password from
chat, commit `.env`, or place a password in source code. Set
`AUTH_ACCESS_TOKEN_SECRET` to a stable random secret of at least 32 characters in
production. Configure SMTP variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`,
`SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`) to enable password reset email.

After confirming the target database, create the auth tables and the first admin:

```sh
npm run db:migrate
npm run db:admin:create
```

The admin creation command is idempotent and only creates
`BOOTSTRAP_ADMIN_EMAIL` (default `admin@mughaloptical.com`) when it does not
already exist. It stores a scrypt password hash and never prints the password.
There is deliberately no public admin registration endpoint.

Auth routes: `POST /api/auth/login`, `POST /api/auth/refresh`,
`POST /api/auth/logout`, `POST /api/auth/forgot-password`,
`POST /api/auth/reset-password`, `GET /api/auth/profile`,
`PATCH /api/auth/profile`, and `PATCH /api/auth/profile/password`.
Access tokens are short-lived Bearer tokens; refresh tokens are rotated,
HttpOnly cookies. These are first-party admin auth APIs, not Google/social OAuth.
Password-reset requests return an explicit 503 until SMTP is configured.

The original API-plan PDF is at `../Mughal-Optical-API-List.pdf`. The implemented
admin authentication contract is summarized above; dashboard catalog endpoint
details and request fields are documented below.

### Admin dashboard catalog APIs

All routes below require an admin Bearer access token. List endpoints support
`q`, `page`, and `limit` (1–100); products also support `category`, while categories
and branches support `status=all|active|inactive`.

- Products: `GET/POST /api/admin/products`,
  `GET/PATCH/DELETE /api/admin/products/:id`.
- Categories: `GET/POST /api/admin/categories`,
  `GET/PATCH/DELETE /api/admin/categories/:id`.
- Branches: `GET/POST /api/admin/branches`,
  `GET/PATCH/DELETE /api/admin/branches/:id`.
- Orders: `GET /api/admin/orders`, `GET /api/admin/orders/:id`,
  `PATCH /api/admin/orders/:id/status`.
- Appointments: `GET /api/admin/appointments`,
  `GET /api/admin/appointments/:id`,
  `PATCH /api/admin/appointments/:id/status`.
- Customers: `GET /api/admin/customers`, `GET /api/admin/customers/:phone`.
- Dashboard summary: `GET /api/admin/dashboard/summary`.

List responses include `items`, `total`, `page`, `limit`, and `pages`. Product
gallery and try-on images are stored with the product; total image data is limited
to 18 MB per write. Categories referenced by products cannot be deleted. The
dashboard uses these persistent APIs; the public website now reads the same
catalog and creates the same orders and appointment requests.

Orders support `q`, `status`, `page`, and `limit`; appointments also support an
exact `branch` filter. Status updates validate their allowed values. Customers
are read-only summaries grouped from recorded orders, not customer login accounts.
Dashboard metrics/recent records are computed from the same database. No fake
sample orders or appointments are inserted by migrations; these screens stay
empty until customers submit orders or appointment requests.

Create/update product bodies use the dashboard `Product` shape: `code`, `name`,
`category`, `shapeCategory`, `price`, `images`, `tryOnImage`, `material`, `shape`,
`dimensions`, `lensWidth`, `bridgeWidth`, `templeLength`, `colorway`, `weight`,
`description`, and `features`. Category bodies use `name`, `slug`, `description`,
and `isActive`; branch bodies use `name`, `city`, `address`, `phone1`, `phone2`,
`landline`, `email`, `hours`, and `isActive`. Create responses return the created
resource in the standard `{ success, data, meta }` envelope; validation errors
return one readable message in `error.message`, without raw validator details.
For example:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check your information: Phone number is too short. Please enter a valid phone number with its area or country code."
  },
  "meta": { "requestId": "..." }
}
```

Duplicate unique values return HTTP 409.

### Public website APIs

These routes do not require an admin token. Products and branches are served from
active catalog records; orders and appointment requests are stored in the same
tables shown in the admin dashboard.

- `GET /api/store/products`: supports `q`, `category`, `shape`, `sort=newest|price-asc|price-desc`, `page`, and `limit`.
- `GET /api/store/products/:id`: returns a single product only when its category is active.
- `GET /api/store/categories`: returns active categories and product counts.
- `GET /api/store/branches`: returns active branch contact details.
- `POST /api/store/orders`: creates a pending Cash on Delivery order from product IDs, lens types, quantities, and delivery details. The server re-reads current product prices and calculates lens prices, shipping, and totals; client-submitted prices are never trusted. Other payment methods are rejected.
- `POST /api/store/appointments`: creates a pending appointment request for an active branch. Services and times are validated, and dates before the current Pakistan date are rejected.

The storefront pages load products, categories, and branch details from these
APIs. Checkout creates a database order, and the consultation form creates an
appointment visible in the admin dashboard. Appointment submissions are requests
until the branch confirms them. The storefront also has an optional WhatsApp
order link: it opens WhatsApp with a pre-filled cart message for the customer to
review and send; WhatsApp messages do not automatically create dashboard orders.
Set `VITE_WHATSAPP_NUMBER` in the frontend environment to the store's number in
international digits (no plus sign); it currently defaults to the primary
Baghbanpura contact number. No payment gateway or online bank-transfer flow is
connected.

Apply the appointment contact-email migration along with the other migrations:

```sh
npm run db:migrate
```

The default server address is `http://127.0.0.1:4000`. Startup verifies the MySQL
connection before listening. Admin authentication, dashboard, and public
storefront routes are live after applying migrations and provisioning an admin.
Other undefined routes return JSON 404.
Nothing automatically runs migrations, seeds data, or synchronizes models at startup.

## Organization

- `src/app.ts`: Express middleware setup, separate from server startup.
- `src/server.ts`: MySQL connectivity, HTTP listener and graceful shutdown.
- `src/routes/`: Endpoint registration for admin authentication and dashboard APIs.
- `src/controllers/`: HTTP request and response handling.
- `src/services/`: Business operations and transaction boundaries.
- `src/models/`: TypeScript Sequelize models and relationships.
- `src/validators/`: Request validation using Zod.
- `src/middleware/`: Shared request handling and errors.
- `src/config/`: Application database instance and logging.
- `config/env.cjs`: Shared environment loading and validation.
- `config/database.cjs`: Single database configuration for the app and CLI.
- `database/migrations/`: Schema changes, with `up` and `down` functions.
- `database/seeders/`: Explicit seed data operations.
- `scripts/`: Database connectivity command.
- `tests/`: Foundation, auth and dashboard API validation tests that do not need a live database.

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
IP-based rate limits. The frontend admin authentication flow uses the backend API. Website and admin
business-data pages still use their local preview stores.
