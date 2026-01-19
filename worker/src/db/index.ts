/**
 * Database Connection
 * 
 * Provides database connection and Drizzle ORM setup
 */

import { drizzle } from 'drizzle-orm/d1';
import { Env } from '../types/env';
import * as schema from './schema';

/**
 * Get Drizzle database instance
 */
export function getDatabase(env: Env) {
  return drizzle(env.DB, { schema });
}

/**
 * Export schema for use in services
 */
export { schema };
