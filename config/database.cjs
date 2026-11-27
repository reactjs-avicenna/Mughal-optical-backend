const env = require('./env.cjs');

/** @type {import('sequelize').Options} */
const shared = {
  dialect: env.DB_CONNECTION,
  host: env.DB_HOST,
  port: env.DB_PORT,
  username: env.DB_USERNAME,
  password: env.DB_PASSWORD,
  logging: false,
  pool: { max: env.DB_POOL_MAX, min: 0, acquire: 30000, idle: 10000 },
  migrationStorage: 'sequelize',
  migrationStorageTableName: 'SequelizeMeta',
  seederStorage: 'sequelize',
  seederStorageTableName: 'SequelizeData',
};

module.exports = {
  development: { ...shared, database: env.DB_DATABASE },
  test: { ...shared, database: env.DB_TEST_DATABASE },
  production: { ...shared, database: env.DB_DATABASE },
};
