/**
 * File Path: tests/unit/validators.test.js
 *
 * Unit Tests for Request Validators Middleware
 *
 * These tests verify the behavior of validation middlewares used for:
 * - Authentication (registration and login)
 * - Project routes (project ID, add project, update project)
 *
 * The tests run validators inside a minimal Express app using Supertest
 * to simulate real HTTP requests and responses.
 *
 * Test Coverage:
 * - validateRegister:
 *   - Accepts valid registration data
 *   - Rejects too short names
 *   - Rejects invalid email formats
 *   - Rejects too short passwords
 *   - Rejects passwords without digits or without letters
 *   - Rejects missing required fields
 *
 * - validateLogin:
 *   - Accepts valid login data
 *   - Rejects invalid or missing email
 *   - Rejects missing password
 *
 * - validateProjectId:
 *   - Accepts a valid MongoDB ObjectId
 *   - Rejects invalid IDs
 *
 * - validateAddProject:
 *   - Accepts minimal valid project data
 *   - Accepts all optional fields (status, tags)
 *   - Rejects too short names
 *   - Rejects invalid status values
 *   - Rejects non-array tags
 *
 * - validateUpdateProject:
 *   - Accepts partial update payloads
 *   - Accepts multiple updatable fields
 *   - Rejects invalid project ID
 *   - Rejects invalid status values
 */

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

// Helper to create a test app with validators and a handler
function createTestApp(validators, handler) {
  const app = express();
  app.use(express.json());
  app.post("/test", validators, handler);
  return supertest(app);
}

describe("Authentication validators", () => {
  describe("validateRegister", () => {
    let request;

    beforeEach(() => {
      request = createTestApp(validateRegister, (req, res) => {
        res.status(200).json({ success: true });
      });
    });

    it("should accept valid data", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "SecurePass123",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should reject a too short name", async () => {
      const res = await request.post("/test").send({
        name: "J",
        email: "john@example.com",
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors).toBeDefined();
      expect(res.body.errors.some((e) => e.field === "name")).toBe(true);
    });

    it("should reject an invalid email", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "not-an-email",
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "email")).toBe(true);
    });

    it("should reject a too short password", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "12345",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });

    it("should reject a password without a digit", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "NoNumbers",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });

    it("should reject a password without a letter", async () => {
      const res = await request.post("/test").send({
        name: "John Doe",
        email: "john@example.com",
        password: "123456789",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });

    it("should reject missing fields", async () => {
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

    it("should accept valid data", async () => {
      const res = await request.post("/test").send({
        email: "john@example.com",
        password: "SecurePass123",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should reject an invalid email", async () => {
      const res = await request.post("/test").send({
        email: "not-an-email",
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "email")).toBe(true);
    });

    it("should reject a missing email", async () => {
      const res = await request.post("/test").send({
        password: "SecurePass123",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "email")).toBe(true);
    });

    it("should reject a missing password", async () => {
      const res = await request.post("/test").send({
        email: "john@example.com",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "password")).toBe(true);
    });
  });
});

describe("Project validators", () => {
  describe("validateProjectId", () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.get("/test/:id", validateProjectId, (req, res) => {
        res.status(200).json({ success: true });
      });
    });

    it("should accept a valid MongoDB ID", async () => {
      const res = await supertest(app).get("/test/507f1f77bcf86cd799439011");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should reject an invalid ID", async () => {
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

    it("should accept minimal valid data", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "A great project description",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should accept all optional fields", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "A great project description",
        status: "in_progress",
        tags: ["javascript", "react"],
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should reject a too short name", async () => {
      const res = await request.post("/test").send({
        name: "A",
        description: "Valid description",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "name")).toBe(true);
    });

    it("should reject an invalid status", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "Valid description",
        status: "invalid-status",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "status")).toBe(true);
    });

    it("should reject tags that are not an array", async () => {
      const res = await request.post("/test").send({
        name: "My Project",
        description: "Valid description",
        tags: "not-an-array",
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.some((e) => e.field === "tags")).toBe(true);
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

    it("should accept a partial update", async () => {
      const res = await supertest(app)
        .put("/test/507f1f77bcf86cd799439011")
        .send({
          name: "Updated Name",
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("should accept multiple fields to update", async () => {
      const res = await supertest(app)
        .put("/test/507f1f77bcf86cd799439011")
        .send({
          name: "Updated Name",
          description: "Updated description",
          status: "completed",
        });

      expect(res.status).toBe(200);
    });

    it("should reject an invalid ID", async () => {
      const res = await supertest(app).put("/test/invalid-id").send({
        name: "Updated Name",
      });

      expect(res.status).toBe(400);
    });

    it("should reject an invalid status", async () => {
      const res = await supertest(app)
        .put("/test/507f1f77bcf86cd799439011")
        .send({
          status: "invalid-status",
        });

      expect(res.status).toBe(400);
    });
  });
});
