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
      expect(user.id).toBeDefined(); // UUID custom
      expect(user.name).toBe("Test User");
      expect(user.email).toBe("test@example.com");
      expect(user.projects).toEqual([]);
    });

    it("devrait générer un UUID unique pour chaque utilisateur", async () => {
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

      expect(user1.id).toBeDefined();
      expect(user2.id).toBeDefined();
      expect(user1.id).not.toBe(user2.id);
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
      expect(project.id).toBeDefined(); // UUID custom
      expect(project.name).toBe("Test Project");
      expect(project.description).toBe("A test project");
      expect(project.owner.toString()).toBe(testUser._id.toString());
    });

    it("devrait appliquer les valeurs par défaut", async () => {
      const project = await Project.create({
        name: "Minimal Project",
        description: "Just the basics",
        owner: testUser._id,
      });

      expect(project.status).toBe("active");
      expect(project.visibility).toBe("private");
      expect(project.color).toBe("#3b82f6");
      expect(project.tags).toEqual([]);
      expect(project.members).toEqual([]);
      expect(project.issues).toEqual([]);
      expect(project.tasks).toEqual([]);
    });

    it("devrait initialiser les statistiques à zéro", async () => {
      const project = await Project.create({
        name: "Stats Project",
        description: "Testing stats",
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
        description: "Testing timestamps",
        owner: testUser._id,
      });

      expect(project.createdAt).toBeDefined();
      expect(project.updatedAt).toBeDefined();
      expect(project.createdAt).toBeInstanceOf(Date);
      expect(project.updatedAt).toBeInstanceOf(Date);
    });

    it("devrait générer un UUID unique pour chaque projet", async () => {
      const project1 = await Project.create({
        name: "Project 1",
        description: "First",
        owner: testUser._id,
      });

      const project2 = await Project.create({
        name: "Project 2",
        description: "Second",
        owner: testUser._id,
      });

      expect(project1.id).toBeDefined();
      expect(project2.id).toBeDefined();
      expect(project1.id).not.toBe(project2.id);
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
          description: "Testing status",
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
          description: "Testing",
          owner: testUser._id,
          status: "invalid-status",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/is not a valid enum value/);
      }
    });

    it("devrait accepter les deux valeurs de visibilité", async () => {
      const publicProject = await Project.create({
        name: "Public Project",
        description: "Public",
        owner: testUser._id,
        visibility: "public",
      });

      const privateProject = await Project.create({
        name: "Private Project",
        description: "Private",
        owner: testUser._id,
        visibility: "private",
      });

      expect(publicProject.visibility).toBe("public");
      expect(privateProject.visibility).toBe("private");
    });

    it("devrait échouer sans nom", async () => {
      try {
        await Project.create({
          description: "No name",
          owner: testUser._id,
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `name` is required/);
      }
    });

    it("devrait échouer sans description", async () => {
      try {
        await Project.create({
          name: "No Description",
          owner: testUser._id,
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(
          /required|Path `description` is required/,
        );
      }
    });

    it("devrait échouer sans owner", async () => {
      try {
        await Project.create({
          name: "No Owner",
          description: "Testing",
        });
        expect.fail("Devrait échouer");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `owner` is required/);
      }
    });
  });

  describe("Gestion des membres", () => {
    it("devrait ajouter des membres avec des rôles", async () => {
      const user2 = await User.create({
        name: "Member",
        email: "member@example.com",
        password: "pass123",
      });

      const project = await Project.create({
        name: "Team Project",
        description: "Testing members",
        owner: testUser._id,
        members: [
          {
            user: testUser._id,
            role: "owner",
          },
          {
            user: user2._id,
            role: "member",
          },
        ],
      });

      expect(project.members).toHaveLength(2);
      expect(project.members[0].role).toBe("owner");
      expect(project.members[1].role).toBe("member");
      expect(project.members[1].joinedAt).toBeInstanceOf(Date);
    });

    it("devrait accepter tous les rôles valides", async () => {
      const roles = ["owner", "admin", "member", "viewer"];

      for (const role of roles) {
        const project = await Project.create({
          name: `Project ${role}`,
          description: "Testing roles",
          owner: testUser._id,
          members: [
            {
              user: testUser._id,
              role: role,
            },
          ],
        });

        expect(project.members[0].role).toBe(role);
      }
    });
  });

  describe("Tags et couleurs", () => {
    it("devrait accepter plusieurs tags", async () => {
      const project = await Project.create({
        name: "Tagged Project",
        description: "Testing tags",
        owner: testUser._id,
        tags: ["javascript", "react", "node"],
      });

      expect(project.tags).toEqual(["javascript", "react", "node"]);
    });

    it("devrait accepter une couleur personnalisée", async () => {
      const project = await Project.create({
        name: "Colored Project",
        description: "Testing color",
        owner: testUser._id,
        color: "#ff5733",
      });

      expect(project.color).toBe("#ff5733");
    });
  });

  describe("Mise à jour de projet", () => {
    it("devrait mettre à jour le timestamp updatedAt", async () => {
      const project = await Project.create({
        name: "Original Name",
        description: "Original",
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
