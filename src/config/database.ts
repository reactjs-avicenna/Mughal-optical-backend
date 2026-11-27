import { Sequelize } from 'sequelize';
import env from '../../config/env.cjs';
import configurations from '../../config/database.cjs';

// The app and sequelize-cli share the same connection settings.
export const database = new Sequelize(configurations[env.NODE_ENV]);
