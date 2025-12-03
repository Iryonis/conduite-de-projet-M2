/**
 * Winston Logger Configuration
 *
 * This module configures and exports a Winston logger instance for application-wide logging.
 *
 * Features:
 * - Logs errors to error.log
 * - Logs all levels to combined.log
 * - Console logging in development mode
 * - Automatic log rotation (5MB max file size, 5 files retained)
 * - Timestamp formatting
 * - Stack trace logging for errors
 */

import winston from "winston";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, "../../logs");
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log format with timestamp and error stack traces
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.errors({ stack: true }),
  winston.format.printf(
    ({ timestamp, level, message, stack }) =>
      `${timestamp} [${level.toUpperCase()}]: ${stack || message}`,
  ),
);

// Create Winston logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: logFormat,
  transports: [
    // Error logs - only log error level messages
    new winston.transports.File({
      filename: path.join(__dirname, "../../logs/error.log"),
      level: "error",
      maxsize: 5242880, // 5MB max file size
      maxFiles: 5, // Keep 5 backup files
    }),
    // Combined logs - log all levels
    new winston.transports.File({
      filename: path.join(__dirname, "../../logs/combined.log"),
      maxsize: 5242880, // 5MB max file size
      maxFiles: 5, // Keep 5 backup files
    }),
  ],
});

// In development mode, also log to console with colors
if (process.env.NODE_ENV !== "production") {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
      ),
    }),
  );
}

export default logger;
