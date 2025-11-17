// tests/integration/models.test.js

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";

beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
});

afterAll(async () => {
  await closeTestDB();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
});

describe("User Model", () => {
  describe("Création d'utilisateur", () => {
    it("devrait créer un utilisateur avec tous les champs requis", async () => {
      const userData = {
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      };

      const user = await User.create(userData);

      expect(user._id).toBeDefined();
      expect(user.name).toBe("Test User");
      expect(user.email).toBe("test@example.com");
      expect(user.projects).toEqual([]);
    });

    it("devrait générer un ID unique pour chaque utilisateur", async () => {
      const user1 = await User.create({
        name: "User 1",
        email: "user1@example.com",
        password: "pass123",
      });

      const user2 = await User.create({
        name: "User 2",
        email: "user2@example.com",
        password: "pass123",
      });

      expect(user1._id).toBeDefined();
      expect(user2._id).toBeDefined();
      expect(user1._id.toString()).not.toBe(user2._id.toString());
    });

    it("devrait hasher le mot de passe avant la sauvegarde", async () => {
      const user = await User.create({
        name: "Test User",
        email: "test@example.com",
        password: "plainPassword",
      });

      expect(user.password).not.toBe("plainPassword");
      expect(user.password).toMatch(/^\$2[aby]\$/); // Format bcrypt
    });

    it("devrait échouer sans nom", async () => {
      try {
        await User.create({
          email: "test@example.com",
          password: "password123",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `name` is required/);
      }
    });

    it("devrait échouer sans email", async () => {
      try {
        await User.create({
          name: "Test User",
          password: "password123",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `email` is required/);
      }
    });

    it("devrait échouer sans mot de passe", async () => {
      try {
        await User.create({
          name: "Test User",
          email: "test@example.com",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `password` is required/);
      }
    });

    it("devrait empêcher les emails en double", async () => {
      await User.create({
        name: "User 1",
        email: "duplicate@example.com",
        password: "pass123",
      });

      try {
        await User.create({
          name: "User 2",
          email: "duplicate@example.com",
          password: "pass123",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.code).toBe(11000); // Code d'erreur MongoDB pour duplicate key
      }
    });
  });

  describe("Mise à jour d'utilisateur", () => {
    it("devrait hasher le nouveau mot de passe lors d'une mise à jour", async () => {
      const user = await User.create({
        name: "Test User",
        email: "test@example.com",
        password: "originalPassword",
      });

      const originalHash = user.password;

      user.password = "newPassword";
      await user.save();

      expect(user.password).not.toBe("newPassword");
      expect(user.password).not.toBe(originalHash);
      expect(user.password).toMatch(/^\$2[aby]\$/);
    });

    it("ne devrait pas hasher le mot de passe si non modifié", async () => {
      const user = await User.create({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });

      const originalHash = user.password;

      user.name = "Updated Name";
      await user.save();

      expect(user.password).toBe(originalHash);
    });
  });
});

describe("Project Model", () => {
  let testUser;

  beforeEach(async () => {
    testUser = await User.create({
      name: "Project Owner",
      email: "owner@example.com",
      password: "pass123",
    });
  });

  describe("Création de projet", () => {
    it("devrait créer un projet avec tous les champs requis", async () => {
      const projectData = {
        name: "Test Project",
        description: "A test project",
        owner: testUser._id,
      };

      const project = await Project.create(projectData);

      expect(project._id).toBeDefined();
      expect(project.name).toBe("Test Project");
      expect(project.description).toBe("A test project");
      expect(project.owner.toString()).toBe(testUser._id.toString());
    });

    it("devrait appliquer les valeurs par défaut", async () => {
      const project = await Project.create({
        name: "Minimal Project",
        owner: testUser._id,
      });

      expect(project.status).toBe("active");
      expect(project.tags).toEqual([]);
      expect(project.members).toEqual([]);
      expect(project.issues).toEqual([]);
      expect(project.tasks).toEqual([]);
    });

    it("devrait initialiser les statistiques à zéro", async () => {
      const project = await Project.create({
        name: "Stats Project",
        owner: testUser._id,
      });

      expect(project.stats.tasksCount).toBe(0);
      expect(project.stats.completedTasksCount).toBe(0);
      expect(project.stats.issuesCount).toBe(0);
      expect(project.stats.openIssuesCount).toBe(0);
      expect(project.stats.closedIssuesCount).toBe(0);
    });

    it("devrait créer des timestamps automatiquement", async () => {
      const project = await Project.create({
        name: "Timestamped Project",
        owner: testUser._id,
      });

      expect(project.createdAt).toBeDefined();
      expect(project.updatedAt).toBeDefined();
      expect(project.createdAt).toBeInstanceOf(Date);
      expect(project.updatedAt).toBeInstanceOf(Date);
    });

    it("devrait générer un ID unique pour chaque projet", async () => {
      const project1 = await Project.create({
        name: "Project 1",
        owner: testUser._id,
      });

      const project2 = await Project.create({
        name: "Project 2",
        owner: testUser._id,
      });

      expect(project1._id).toBeDefined();
      expect(project2._id).toBeDefined();
      expect(project1._id.toString()).not.toBe(project2._id.toString());
    });

    it("devrait accepter tous les statuts valides", async () => {
      const statuses = [
        "active",
        "archived",
        "in_progress",
        "completed",
        "on_hold",
      ];

      for (const status of statuses) {
        const project = await Project.create({
          name: `Project ${status}`,
          owner: testUser._id,
          status: status,
        });

        expect(project.status).toBe(status);
      }
    });

    it("devrait rejeter un statut invalide", async () => {
      try {
        await Project.create({
          name: "Invalid Status Project",
          owner: testUser._id,
          status: "invalid-status",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/is not a valid enum value/);
      }
    });

    it("devrait échouer sans nom", async () => {
      try {
        await Project.create({
          owner: testUser._id,
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `name` is required/);
      }
    });

    it("devrait échouer sans owner", async () => {
      try {
        await Project.create({
          name: "No Owner",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `owner` is required/);
      }
    });
  });

  describe("Gestion des membres", () => {
    it("devrait ajouter des membres", async () => {
      const user2 = await User.create({
        name: "Member",
        email: "member@example.com",
        password: "pass123",
      });

      const project = await Project.create({
        name: "Team Project",
        owner: testUser._id,
        members: [
          {
            user: testUser._id,
          },
          {
            user: user2._id,
          },
        ],
      });

      expect(project.members).toHaveLength(2);
      expect(project.members[1].joinedAt).toBeInstanceOf(Date);
    });
  });

  describe("Tags", () => {
    it("devrait accepter plusieurs tags", async () => {
      const project = await Project.create({
        name: "Tagged Project",
        owner: testUser._id,
        tags: ["javascript", "react", "node"],
      });

      expect(project.tags).toEqual(["javascript", "react", "node"]);
    });
  });

  describe("Mise à jour de projet", () => {
    it("devrait mettre à jour le timestamp updatedAt", async () => {
      const project = await Project.create({
        name: "Original Name",
        owner: testUser._id,
      });

      const originalUpdatedAt = project.updatedAt;

      // Attendre un peu pour s'assurer que le timestamp change
      await new Promise((resolve) => setTimeout(resolve, 10));

      project.name = "Updated Name";
      await project.save();

      expect(project.updatedAt.getTime()).toBeGreaterThan(
        originalUpdatedAt.getTime(),
      );
    });
  });
});