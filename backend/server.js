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

// Charger le .env depuis la racine du projet
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "..", ".env") });

const host = process.env.HOST;
const port = process.env.PORT;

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
  apis: ["./src/routes/*.js"],
};

const app = express();
connectDb();

const openapiSpecification = swaggerJsDoc(options);
app.use("/api-docs", serve, setup(openapiSpecification));
app.use("/docs", (req, res) => {
  res.redirect("/api-docs");
});

// Middlewares de logging
app.use(requestLogger);
app.use(morgan("combined"));

app.use(express.json());
app.use("/api", routes);

app.get("/", function (req, res) {
  res.redirect("/docs");
});

// Middleware de gestion d'erreurs (doit être en dernier)
app.use(errorHandler);

app.listen(port, host, () => {
  logger.info(`Server is running on http://${host}:${port}`);
  console.log(`Server is running on http://${host}:${port}`);
});
