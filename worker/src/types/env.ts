/**
 * Environment Types
 * 
 * Defines TypeScript types for Cloudflare Worker environment bindings
 */

export interface Env {
  // D1 Database binding
  DB: D1Database;

  // Environment variables
  CLERK_SECRET_KEY: string;
  ALLOWED_ORIGINS: string;
  ALLOW_AUTH_BYPASS?: string;
}
