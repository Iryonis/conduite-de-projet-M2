import logger from "../config/logger.js";

// Middleware pour logger toutes les requêtes
export function requestLogger(req, res, next) {
  const start = Date.now();

  // Log après la réponse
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

// Middleware pour gérer les erreurs non catchées
// Note: '_next' est requis (4 params) pour qu'Express reconnaisse cette fonction comme error handler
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
