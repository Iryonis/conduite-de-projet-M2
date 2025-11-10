import express from "express";
import swaggerJsDoc from "swagger-jsdoc";
import { serve, setup } from "swagger-ui-express";
import morgan from "morgan";

import routes from "./routes/index.js";

const host = process.env.HOST || "127.0.0.1";
const port = process.env.PORT || 5000;

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Contact REST API",
      description: "A REST API built with Express and MongoDB.",
      version: "0.1",
    },
    servers: [
      {
        url: `http://${host}:${port}/api`,
        description: "Development server",
      },
    ],
  },
  apis: ["./src/routes/*.js"],
};

const app = express();

const openapiSpecification = swaggerJsDoc(options);
app.use("/docs", serve, setup(openapiSpecification));
app.use(morgan("combined"));
app.use(express.json());
app.use("/api", routes);

app.get("/", function (req, res) {
  res.redirect("/docs");
});

export default app;
