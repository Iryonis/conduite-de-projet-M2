/**
 * Request Logging Middleware
 *
 * This module provides middleware for logging HTTP requests and handling errors.
 * It uses Winston logger for persistent logging to files.
 *
 * Features:
 * - Logs all incoming HTTP requests
 * - Records response status, duration, and user information
 * - Separate error logging for failed requests (status >= 400)
 * - Global error handler for uncaught exceptions in routes
 */

import logger from "../config/logger.js";

/**
 * Middleware to log all incoming HTTP requests
 *
 * Logs request method, URL, response status, and request duration.
 * Errors (status >= 400) are logged at error level, others at info level.
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
export function requestLogger(req, res, next) {
  const start = Date.now();

  // Log after response is sent
  res.on("finish", () => {
    const duration = Date.now() - start;
    const logMessage = `${req.method} ${req.originalUrl} - Status: ${res.statusCode} - ${duration}ms`;

    if (res.statusCode >= 400) {
      logger.error(logMessage);
    } else {
      logger.info(logMessage);
    }
  });

  next();
}

/**
 * Global error handling middleware
 *
 * Catches unhandled errors from previous middleware/routes and logs them.
 * Note: The '_next' parameter (4 params total) is required for Express
 * to recognize this function as an error handler.
 *
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} _next - Express next function (unused but required)
 */
export function errorHandler(err, req, res, _next) {
  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, {
    error: err.message,
    stack: err.stack,
    body: req.body,
    user: req.user?.id,
  });

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
}
