/**
 * Backend Server Entry Point
 *
 * This is the main entry point for the Express REST API server.
 * It configures middleware, routes, Swagger documentation, and error handling.
 *
 * Key Features:
 * - JWT-based authentication
 * - MongoDB database connection
 * - Swagger API documentation
 * - Request logging with Winston and Morgan
 * - Comprehensive error handling
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import express from "express";
import swaggerJsDoc from "swagger-jsdoc";
import { serve, setup } from "swagger-ui-express";
import morgan from "morgan";

import connectDb from "./src/config/db.js";
import routes from "./src/routes/index.js";
import { requestLogger, errorHandler } from "./src/middleware/requestLogger.js";
import logger from "./src/config/logger.js";

// Load .env file from the project root directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "..", ".env") });

// Get server configuration from environment variables
const host = process.env.HOST;
const port = process.env.PORT;

// Swagger/OpenAPI configuration
// This defines the API documentation structure and authentication scheme
const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Project Management REST API",
      description:
        "A REST API for project management with releases, issues, and tasks.",
      version: "4.0.0",
    },
    servers: [
      {
        url: `http://${host}:${port}/api`,
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  // API routes documentation is extracted from JSDoc comments in route files
  apis: ["./src/routes/*.js"],
};

// Initialize Express application
const app = express();

// Connect to MongoDB database
connectDb();

// Generate OpenAPI specification from Swagger comments
const openapiSpecification = swaggerJsDoc(options);

// Setup Swagger UI for API documentation
// Accessible at /api-docs and /docs
app.use("/api-docs", serve, setup(openapiSpecification));
app.use("/docs", (req, res) => {
  res.redirect("/api-docs");
});

// Request logging middlewares
// requestLogger: Custom Winston-based logger for detailed logging
// morgan: HTTP request logger in combined format
app.use(requestLogger);
app.use(morgan("combined"));

// Body parser middleware - parse JSON request bodies
app.use(express.json());

// Mount API routes under /api prefix
app.use("/api", routes);

// Root endpoint - redirect to API documentation
app.get("/", function (req, res) {
  res.redirect("/docs");
});

// Error handling middleware - must be last in the middleware stack
// Catches and logs any unhandled errors from previous middlewares
app.use(errorHandler);

// Start the Express server
app.listen(port, host, () => {
  logger.info(`Server is running on http://${host}:${port}`);
  console.log(`Server is running on http://${host}:${port}`);
});
