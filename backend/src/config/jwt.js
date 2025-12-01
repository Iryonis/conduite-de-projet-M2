/**
 * JWT Configuration
 *
 * This module exports centralized JWT configuration values used throughout
 * the application for token generation and verification.
 *
 * Environment variables:
 * - JWT_SECRET: Secret key for signing JWT tokens (required)
 * - JWT_EXPIRES_IN: Token expiration time (optional, defaults to 2h)
 *
 * The JWT_SECRET is validated at startup to ensure security is properly configured.
 */

// JWT secret key - used for signing and verifying tokens
export const JWT_SECRET = process.env.JWT_SECRET;

// Token expiration time - defaults to 2 hours if not specified
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "2h";

// Validate that JWT_SECRET is defined (critical for security)
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET must be defined in environment variables");
}
