/**
 * JWT Authentication Middleware
 *
 * This middleware validates JWT tokens from the Authorization header
 * and protects routes that require authentication.
 *
 * Usage: Apply to routes that need authentication
 * Example: router.get('/protected', requireAuth, handler)
 *
 * The middleware:
 * - Extracts the token from the Authorization header
 * - Verifies the token using JWT_SECRET
 * - Attaches the decoded user info to req.user
 * - Returns 401 if token is missing or invalid
 */

import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/jwt.js";

/**
 * Middleware function to require JWT authentication
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} 401 response if authentication fails, otherwise calls next()
 */
export function requireAuth(req, res, next) {
  const token = req.headers["authorization"];

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({ success: false, message: "Invalid token" });
    }
    req.user = user;
    next();
  });
}
