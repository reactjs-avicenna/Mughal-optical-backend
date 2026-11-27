import { database } from '../src/config/database';

async function check() {
  try {
    await database.authenticate();
    console.log('MySQL connection successful.');
  } catch {
    console.error('MySQL connection failed. Check the MySQL service and backend .env credentials.');
    process.exitCode = 1;
  } finally {
    await database.close();
  }
}

void check();
