/**
 * API Configuration
 * Single Source of Truth for API URLs in the Hybrid Environment.
 */

// In Hybrid Mode (Local Frontend + Remote Worker), we MUST use 127.0.0.1
// to avoid Node.js/Windows localhost IPv6 resolution bugs.
export const HYBRID_API_URL = 'http://127.0.0.1:8787';

export const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_WORKER_API_URL ||
    HYBRID_API_URL;

export const IS_DEV = process.env.NODE_ENV !== 'production';
