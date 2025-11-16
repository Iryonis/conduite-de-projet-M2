// tests/unit/validators.test.js
import { describe, it, expect, beforeEach } from "vitest";
import express from "express";
import supertest from "supertest";
import {
  validateRegister,
  validateLogin,
  validateProjectId,
  validateAddProject,
  validateUpdateProject,
} from "../../src/middleware/validators.js";

// Helper pour créer une app de test
function createTestApp(validators, handler) {
  const app = express();
  app.use(express.json());
  app.post("/test", validators, handler);
  return supertest(app);
}

describe("Validateurs d'authentification", () => {
  describe("validateRegister", () => {
    let request;

    beforeEach(() => {
      request = createTestApp(validateRegister, (req, res) => {
        res.status(200).json({ success: true });
      });
    });

    it("devrait accepter des données valides", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "SecurePass123",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("devrait rejeter un nom trop court", async () => {
      const res = await request.post("/test").send({
        name: "J",
        email: "john@example.com",
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors).toBeDefined();
      expect(res.body.errors.some((e) => e.field === "name")).toBe(true);
    });

    it("devrait rejeter un email invalide", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "not-an-email",
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "email")).toBe(true);
    });

    it("devrait rejeter un mot de passe trop court", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "12345",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });

    it("devrait rejeter un mot de passe sans chiffre", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "NoNumbers",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });

    it("devrait rejeter un mot de passe sans lettre", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "123456789",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });

    it("devrait rejeter des champs manquants", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.length).toBeGreaterThan(0);
    });
  });

  describe("validateLogin", () => {
    let request;

    beforeEach(() => {
      request = createTestApp(validateLogin, (req, res) => {
        res.status(200).json({ success: true });
      });
    });

    it("devrait accepter des données valides", async () => {
      const res = await request.post("/test").send({
        email: "john@example.com",
        password: "SecurePass123",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("devrait rejeter un email invalide", async () => {
      const res = await request.post("/test").send({
        email: "not-an-email",
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "email")).toBe(true);
    });

    it("devrait rejeter un email manquant", async () => {
      const res = await request.post("/test").send({
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "email")).toBe(true);
    });

    it("devrait rejeter un mot de passe manquant", async () => {
      const res = await request.post("/test").send({
        email: "john@example.com",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });
  });
});

describe("Validateurs de projets", () => {
  describe("validateProjectId", () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.get("/test/:id", validateProjectId, (req, res) => {
        res.status(200).json({ success: true });
      });
    });

    it("devrait accepter un ID MongoDB valide", async () => {
      const res = await supertest(app).get("/test/507f1f77bcf86cd799439011");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("devrait rejeter un ID invalide", async () => {
      const res = await supertest(app).get("/test/invalid-id");

      expect(res.status).toBe(400);
      expect(res.body.errors).toBeDefined();
    });
  });

  describe("validateAddProject", () => {
    let request;

    beforeEach(() => {
      request = createTestApp(validateAddProject, (req, res) => {
        res.status(200).json({ success: true });
      });
    });

    it("devrait accepter des données valides minimales", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "A great project description",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("devrait accepter tous les champs optionnels", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "A great project description",
        status: "in_progress",
        visibility: "public",
        tags: ["javascript", "react"],
        color: "#ff5733",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("devrait rejeter un nom trop court", async () => {
      const res = await request.post("/test").send({
        name: "A",
        description: "Valid description",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "name")).toBe(true);
    });

    it("devrait rejeter une description manquante", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "description")).toBe(true);
    });

    it("devrait rejeter un statut invalide", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "Valid description",
        status: "invalid-status",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "status")).toBe(true);
    });

    it("devrait rejeter une visibilité invalide", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "Valid description",
        visibility: "invalid",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "visibility")).toBe(true);
    });

    it("devrait rejeter des tags qui ne sont pas un tableau", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "Valid description",
        tags: "not-an-array",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "tags")).toBe(true);
    });

    it("devrait rejeter une couleur invalide", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "Valid description",
        color: "red",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "color")).toBe(true);
    });

    it("devrait accepter une couleur hexadécimale valide", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "Valid description",
        color: "#3B82F6",
      });

      expect(res.status).toBe(200);
    });
  });

  describe("validateUpdateProject", () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.put("/test/:id", validateUpdateProject, (req, res) => {
        res.status(200).json({ success: true });
      });
    });

    it("devrait accepter une mise à jour partielle", async () => {
      const res = await supertest(app)
        .put("/test/507f1f77bcf86cd799439011")
        .send({
          name: "Updated Name",
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("devrait accepter plusieurs champs à mettre à jour", async () => {
      const res = await supertest(app)
        .put("/test/507f1f77bcf86cd799439011")
        .send({
          name: "Updated Name",
          description: "Updated description",
          status: "completed",
        });

      expect(res.status).toBe(200);
    });

    it("devrait rejeter un ID invalide", async () => {
      const res = await supertest(app).put("/test/invalid-id").send({
        name: "Updated Name",
      });

      expect(res.status).toBe(400);
    });

    it("devrait rejeter un statut invalide", async () => {
      const res = await supertest(app)
        .put("/test/507f1f77bcf86cd799439011")
        .send({
          status: "invalid-status",
        });

      expect(res.status).toBe(400);
    });
  });
});