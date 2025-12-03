/**
 * File Path: tests/integration/routes.integration.test.js
 *
 * This file contains end-to-end integration tests for the Express routes.
 * It covers:
 *  - Authentication routes (/api/users/register, /api/users/login, /api/users)
 *  - Project routes (CRUD operations and member management under /api/projects)
 *  - Root route (/api/)
 *
 * The tests use:
 *  - supertest to simulate HTTP requests against an Express app
 *  - an in-memory MongoDB instance to avoid touching any real database
 */

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import supertest from "supertest";
import express from "express";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import routes from "../../src/routes/index.js";

let app, request, testUser1Token, testUser1Id, testUser2Token, testUser2Id;

/**
 * Global setup:
 *  - Connect to the in-memory test database
 *  - Sync indexes for User and Project models
 *  - Initialize an Express app with JSON parsing and /api routes
 */
beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();

  app = express();
  app.use(express.json());
  app.use("/api", routes);
  request = supertest(app);
});

/**
 * Global teardown:
 *  - Close the in-memory test database
 */
afterAll(async () => {
  await closeTestDB();
});

/**
 * Before each test:
 *  - Clear User and Project collections
 *  - Register and log in two test users through the HTTP API
 *    to obtain their JWT tokens and IDs
 */
beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});

  // Create and log in two test users
  const user1Res = await request.post("/api/users/register").send({
    name: "Test User 1",
    email: "user1@test.com",
    password: "Pass123a",
  });
  testUser1Token = user1Res.body.data.token;
  testUser1Id = user1Res.body.data.user._id;

  const user2Res = await request.post("/api/users/register").send({
    name: "Test User 2",
    email: "user2@test.com",
    password: "Pass456b",
  });
  testUser2Token = user2Res.body.data.token;
  testUser2Id = user2Res.body.data.user._id;
});

/**
 * ======================================================================
 * Authentication Routes - Integration Tests
 * ======================================================================
 */
describe("Authentication Routes - Integration Tests", () => {
  describe("POST /api/users/register", () => {
    it("should create a new user", async () => {
      const res = await request.post("/api/users/register").send({
        name: "New User",
        email: "new@test.com",
        password: "Secure123",
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.name).toBe("New User");
      expect(res.body.data.user.email).toBe("new@test.com");
      expect(res.body.data.user).not.toHaveProperty("password");
      expect(res.body.data.token).toBeTruthy();
    });

    it("should fail with invalid payload data", async () => {
      const res = await request.post("/api/users/register").send({
        name: "X", // Too short
        email: "invalid-email",
        password: "123", // Too short, no letters
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it("should prevent duplicate emails", async () => {
      await request.post("/api/users/register").send({
        name: "User One",
        email: "duplicate@test.com",
        password: "Pass123a",
      });

      const res = await request.post("/api/users/register").send({
        name: "User Two",
        email: "duplicate@test.com",
        password: "Pass456b",
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /api/users/login", () => {
    it("should log in a user with valid credentials", async () => {
      const res = await request.post("/api/users/login").send({
        email: "user1@test.com",
        password: "Pass123a",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe("user1@test.com");
      expect(res.body.data.token).toBeTruthy();
    });

    it("should fail with a non-existing email", async () => {
      const res = await request.post("/api/users/login").send({
        email: "notexist@test.com",
        password: "Pass123a",
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should fail with an incorrect password", async () => {
      const res = await request.post("/api/users/login").send({
        email: "user1@test.com",
        password: "WrongPassword",
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should fail with missing required fields", async () => {
      const res = await request.post("/api/users/login").send({
        email: "user1@test.com",
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/users", () => {
    it("should return all users", async () => {
      const res = await request.get("/api/users");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });
  });
});

/**
 * ======================================================================
 * Project Routes - Integration Tests
 * ======================================================================
 */
describe("Project Routes - Integration Tests", () => {
  describe("POST /api/projects", () => {
    it("should create a project when authenticated", async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "My Project",
          description: "A great project",
          status: "active",
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe("My Project");
      expect(res.body.data.owner._id).toBe(testUser1Id);
      expect(res.body.data.members).toHaveLength(0);
    });

    it("should fail without token", async () => {
      const res = await request.post("/api/projects").send({
        name: "My Project",
        description: "A great project",
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/No token provided/i);
    });

    it("should fail with invalid data", async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "X", // Too short
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/projects", () => {
    beforeEach(async () => {
      // Create multiple projects
      await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "Project 1",
          description: "First project",
          status: "active",
          tags: ["tag1"],
        });

      await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "Project 2",
          description: "Second project",
          status: "completed",
        });

      await request
        .post("/api/projects")
        .set("Authorization", testUser2Token)
        .send({
          name: "Project 3",
          description: "User 2 project",
        });
    });

    it("should return projects belonging to the authenticated user", async () => {
      const res = await request
        .get("/api/projects")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
    });

    it("should filter projects by status", async () => {
      const res = await request
        .get("/api/projects?status=active")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].status).toBe("active");
    });

    it("should filter projects by tags", async () => {
      const res = await request
        .get("/api/projects?tags=tag1")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].tags).toContain("tag1");
    });

    it("should fail without token", async () => {
      const res = await request.get("/api/projects");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/projects/:id", () => {
    let projectId;

    beforeEach(async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "Test Project",
          description: "For testing",
        });
      projectId = res.body.data._id;
    });

    it("should return a project by ID", async () => {
      const res = await request
        .get(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(projectId);
      expect(res.body.data.name).toBe("Test Project");
    });

    it("should fail with an invalid ID format", async () => {
      const res = await request
        .get("/api/projects/invalid-id")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should fail without token", async () => {
      const res = await request.get(`/api/projects/${projectId}`);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("PUT /api/projects/:id", () => {
    let projectId;

    beforeEach(async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "Original Name",
          description: "Original description",
        });
      projectId = res.body.data._id;
    });

    it("should update a project", async () => {
      const res = await request
        .put(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token)
        .send({
          name: "Updated Name",
          status: "completed",
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe("Updated Name");
      expect(res.body.data.status).toBe("completed");
    });

    it("should fail without token", async () => {
      const res = await request.put(`/api/projects/${projectId}`).send({
        name: "Updated Name",
      });

      expect(res.status).toBe(401);
    });

    it("should fail with invalid data (invalid status)", async () => {
      const res = await request
        .put(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token)
        .send({
          status: "invalid-status",
        });

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/projects/:id", () => {
    let projectId;

    beforeEach(async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "To Delete",
          description: "Will be deleted",
        });
      projectId = res.body.data._id;
    });

    it("should delete a project", async () => {
      const res = await request
        .delete(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toMatch(/deleted successfully/i);

      // Verify that the project no longer exists
      const checkRes = await request
        .get(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token);
      expect(checkRes.status).toBe(404);
    });

    it("should fail without token", async () => {
      const res = await request.delete(`/api/projects/${projectId}`);

      expect(res.status).toBe(401);
    });
  });

  describe("Members management", () => {
    let projectId;

    beforeEach(async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "Team Project",
          description: "Multi-user",
        });
      projectId = res.body.data._id;
    });

    describe("POST /api/projects/:id/members", () => {
      it("should add a member to the project", async () => {
        const res = await request
          .post(`/api/projects/${projectId}/members`)
          .set("Authorization", testUser1Token)
          .send({
            userId: testUser2Id,
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.members).toHaveLength(1);
      });

      it("should fail when userId is missing", async () => {
        const res = await request
          .post(`/api/projects/${projectId}/members`)
          .set("Authorization", testUser1Token)
          .send({});

        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/userId is required/i);
      });
    });

    describe("DELETE /api/projects/:id/members/:userId", () => {
      beforeEach(async () => {
        await request
          .post(`/api/projects/${projectId}/members`)
          .set("Authorization", testUser1Token)
          .send({
            userId: testUser2Id,
          });
      });

      it("should remove a member from the project", async () => {
        const res = await request
          .delete(`/api/projects/${projectId}/members/${testUser2Id}`)
          .set("Authorization", testUser1Token);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.members).toHaveLength(0);
      });

      it("should prevent removing the project owner", async () => {
        const res = await request
          .delete(`/api/projects/${projectId}/members/${testUser1Id}`)
          .set("Authorization", testUser1Token);

        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/Cannot remove the project owner/i);
      });
    });
  });
});

/**
 * ======================================================================
 * Root Route - Integration Test
 * ======================================================================
 */
describe("Root route", () => {
  it("GET /api/ should return a welcome message", async () => {
    const res = await request.get("/api/");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("API is Working");
    expect(res.body.message).toBe("Welcome!");
  });
});
