const path = require('node:path');
const { config } = require('dotenv');
const { z } = require('zod');

// npm scripts run from backend/, in development and in production.
config({ path: path.resolve(process.cwd(), '.env'), quiet: true });

const port = z.coerce.number().int().min(1).max(65535);
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: port.default(4000),
  FRONTEND_ORIGIN: z.url().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DB_CONNECTION: z.literal('mysql').default('mysql'),
  DB_HOST: z.string().min(1).default('127.0.0.1'),
  DB_PORT: port.default(3306),
  DB_DATABASE: z.string().min(1).default('mughal_optical'),
  DB_TEST_DATABASE: z.string().min(1).default('mughal_optical_test'),
  DB_USERNAME: z.string().min(1).default('root'),
  DB_PASSWORD: z.string().default(''),
  DB_POOL_MAX: z.coerce.number().int().min(1).default(10),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  // Report field names without including credentials or submitted values.
  const fields = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
  throw new Error(`Invalid environment configuration: ${fields.join(', ')}`);
}

module.exports = result.data;
