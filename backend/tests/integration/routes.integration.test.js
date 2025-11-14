// tests/integration/routes.integration.test.js
process.env.JWT_SECRET = "test-secret-key";
process.env.NODE_ENV = "test";

import {
  describe,
  it,
  expect,
  beforeEach,
  beforeAll,
  afterAll,
} from "vitest";
import supertest from "supertest";
import express from "express";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import routes from "../../src/routes/index.js";

let app, request, testUser1Token, testUser1Id, testUser2Token, testUser2Id;

beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();

  app = express();
  app.use(express.json());
  app.use("/api", routes);
  request = supertest(app);
});

afterAll(async () => {
  await closeTestDB();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});

  // Créer et connecter deux utilisateurs tests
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

describe("Routes d'authentification - Tests d'intégration", () => {
  describe("POST /api/users/register", () => {
    it("devrait créer un nouvel utilisateur", async () => {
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

    it("devrait échouer avec des données invalides", async () => {
      const res = await request.post("/api/users/register").send({
        name: "X", // Trop court
        email: "invalid-email",
        password: "123", // Trop court, pas de lettre
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it("devrait empêcher les emails en double", async () => {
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
    it("devrait connecter un utilisateur avec des identifiants valides", async () => {
      const res = await request.post("/api/users/login").send({
        email: "user1@test.com",
        password: "Pass123a",
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe("user1@test.com");
      expect(res.body.data.token).toBeTruthy();
    });

    it("devrait échouer avec un email inexistant", async () => {
      const res = await request.post("/api/users/login").send({
        email: "notexist@test.com",
        password: "Pass123a",
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("devrait échouer avec un mot de passe incorrect", async () => {
      const res = await request.post("/api/users/login").send({
        email: "user1@test.com",
        password: "WrongPassword",
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("devrait échouer avec des champs manquants", async () => {
      const res = await request.post("/api/users/login").send({
        email: "user1@test.com",
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/users", () => {
    it("devrait retourner tous les utilisateurs", async () => {
      const res = await request.get("/api/users");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });
  });
});

describe("Routes des projets - Tests d'intégration", () => {
  describe("POST /api/projects", () => {
    it("devrait créer un projet avec authentification", async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "My Project",
          description: "A great project",
          status: "active",
          visibility: "private",
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe("My Project");
      expect(res.body.data.owner._id).toBe(testUser1Id);
      expect(res.body.data.members).toHaveLength(1);
    });

    it("devrait échouer sans token", async () => {
      const res = await request.post("/api/projects").send({
        name: "My Project",
        description: "A great project",
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/No token provided/i);
    });

    it("devrait échouer avec des données invalides", async () => {
      const res = await request
        .post("/api/projects")
        .set("Authorization", testUser1Token)
        .send({
          name: "X", // Trop court
          description: "", // Vide
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/projects", () => {
    beforeEach(async () => {
      // Créer plusieurs projets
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
          visibility: "public",
        });

      await request
        .post("/api/projects")
        .set("Authorization", testUser2Token)
        .send({
          name: "Project 3",
          description: "User 2 project",
        });
    });

    it("devrait retourner les projets de l'utilisateur", async () => {
      const res = await request
        .get("/api/projects")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
    });

    it("devrait filtrer par statut", async () => {
      const res = await request
        .get("/api/projects?status=active")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].status).toBe("active");
    });

    it("devrait filtrer par visibilité", async () => {
      const res = await request
        .get("/api/projects?visibility=public")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].visibility).toBe("public");
    });

    it("devrait filtrer par tags", async () => {
      const res = await request
        .get("/api/projects?tags=tag1")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].tags).toContain("tag1");
    });

    it("devrait échouer sans token", async () => {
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

    it("devrait retourner un projet par ID", async () => {
      const res = await request
        .get(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(projectId);
      expect(res.body.data.name).toBe("Test Project");
    });

    it("devrait échouer avec un ID invalide", async () => {
      const res = await request
        .get("/api/projects/invalid-id")
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("devrait échouer sans token", async () => {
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

    it("devrait mettre à jour un projet", async () => {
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

    it("devrait échouer sans token", async () => {
      const res = await request.put(`/api/projects/${projectId}`).send({
        name: "Updated Name",
      });

      expect(res.status).toBe(401);
    });

    it("devrait échouer avec des données invalides", async () => {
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

    it("devrait supprimer un projet", async () => {
      const res = await request
        .delete(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toMatch(/deleted successfully/i);

      // Vérifier que le projet n'existe plus
      const checkRes = await request
        .get(`/api/projects/${projectId}`)
        .set("Authorization", testUser1Token);
      expect(checkRes.status).toBe(404);
    });

    it("devrait échouer sans token", async () => {
      const res = await request.delete(`/api/projects/${projectId}`);

      expect(res.status).toBe(401);
    });
  });

  describe("Gestion des membres", () => {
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
      it("devrait ajouter un membre", async () => {
        const res = await request
          .post(`/api/projects/${projectId}/members`)
          .set("Authorization", testUser1Token)
          .send({
            userId: testUser2Id,
            role: "member",
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.members).toHaveLength(2);
      });

      it("devrait échouer sans userId", async () => {
        const res = await request
          .post(`/api/projects/${projectId}/members`)
          .set("Authorization", testUser1Token)
          .send({
            role: "member",
          });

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
            role: "member",
          });
      });

      it("devrait retirer un membre", async () => {
        const res = await request
          .delete(`/api/projects/${projectId}/members/${testUser2Id}`)
          .set("Authorization", testUser1Token);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.members).toHaveLength(1);
      });

      it("devrait empêcher de retirer le propriétaire", async () => {
        const res = await request
          .delete(`/api/projects/${projectId}/members/${testUser1Id}`)
          .set("Authorization", testUser1Token);

        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/Cannot remove the project owner/i);
      });
    });

    describe("PATCH /api/projects/:id/members/:userId", () => {
      beforeEach(async () => {
        await request
          .post(`/api/projects/${projectId}/members`)
          .set("Authorization", testUser1Token)
          .send({
            userId: testUser2Id,
            role: "member",
          });
      });

      it("devrait mettre à jour le rôle d'un membre", async () => {
        const res = await request
          .patch(`/api/projects/${projectId}/members/${testUser2Id}`)
          .set("Authorization", testUser1Token)
          .send({
            role: "admin",
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        const member = res.body.data.members.find(
          (m) => m.user._id === testUser2Id
        );
        expect(member.role).toBe("admin");
      });

      it("devrait échouer sans rôle", async () => {
        const res = await request
          .patch(`/api/projects/${projectId}/members/${testUser2Id}`)
          .set("Authorization", testUser1Token)
          .send({});

        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/role is required/i);
      });
    });
  });
});

describe("Route racine", () => {
  it("GET /api/ devrait retourner un message de bienvenue", async () => {
    const res = await request.get("/api/");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("API is Working");
    expect(res.body.message).toBe("Welcome!");
  });
});