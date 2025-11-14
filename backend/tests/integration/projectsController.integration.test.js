// tests/integration/projectsController.integration.test.js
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
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as projectsController from "../../src/controllers/projectsController.js";
import * as authController from "../../src/controllers/authController.js";

let testUser1, testUser2;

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

  // Créer des utilisateurs tests
  const user1Result = await authController.registerUser({
    name: "Test User 1",
    email: "user1@example.com",
    password: "Pass123",
  });
  testUser1 = user1Result.data.user;

  const user2Result = await authController.registerUser({
    name: "Test User 2",
    email: "user2@example.com",
    password: "Pass123",
  });
  testUser2 = user2Result.data.user;
});

describe("projectsController.addProject - Tests d'intégration", () => {
  it("devrait créer un projet avec owner et membre initial", async () => {
    const projectData = {
      name: "My First Project",
      description: "A test project",
      status: "active",
      visibility: "private",
    };

    const result = await projectsController.addProject(projectData, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("My First Project");
    expect(result.data.owner._id.toString()).toBe(testUser1._id);
    expect(result.data.members).toHaveLength(1);
    expect(result.data.members[0].user._id.toString()).toBe(testUser1._id);
    expect(result.data.members[0].role).toBe("owner");

    // Vérifier dans la BD
    const projectInDb = await Project.findById(result.data._id);
    expect(projectInDb).toBeTruthy();
    expect(projectInDb.name).toBe("My First Project");
  });

  it("devrait créer un projet avec les valeurs par défaut", async () => {
    const result = await projectsController.addProject(
      {
        name: "Minimal Project",
        description: "Just the basics",
      },
      testUser1._id
    );

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("active");
    expect(result.data.visibility).toBe("private");
    expect(result.data.color).toBe("#3b82f6");
  });

  it("devrait créer un projet avec tags et couleur personnalisée", async () => {
    const result = await projectsController.addProject(
      {
        name: "Tagged Project",
        description: "With tags",
        tags: ["javascript", "react", "node"],
        color: "#ff5733",
      },
      testUser1._id
    );

    expect(result.success).toBe(true);
    expect(result.data.tags).toEqual(["javascript", "react", "node"]);
    expect(result.data.color).toBe("#ff5733");
  });
});

describe("projectsController.getAllProjects - Tests d'intégration", () => {
  beforeEach(async () => {
    // Créer plusieurs projets
    await projectsController.addProject(
      {
        name: "Project 1",
        description: "User 1's project",
        status: "active",
        visibility: "private",
        tags: ["tag1"],
      },
      testUser1._id
    );

    await projectsController.addProject(
      {
        name: "Project 2",
        description: "User 1's second project",
        status: "completed",
        visibility: "public",
        tags: ["tag2"],
      },
      testUser1._id
    );

    await projectsController.addProject(
      {
        name: "Project 3",
        description: "User 2's project",
        status: "active",
        visibility: "public",
      },
      testUser2._id
    );
  });

  it("devrait retourner tous les projets d'un utilisateur", async () => {
    const result = await projectsController.getAllProjects(testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.total).toBe(2);
  });

  it("devrait filtrer par statut", async () => {
    const result = await projectsController.getAllProjects(testUser1._id, {
      status: "active",
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe("Project 1");
  });

  it("devrait filtrer par visibilité", async () => {
    const result = await projectsController.getAllProjects(testUser1._id, {
      visibility: "public",
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe("Project 2");
  });

  it("devrait filtrer par tags", async () => {
    const result = await projectsController.getAllProjects(testUser1._id, {
      tags: ["tag1"],
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe("Project 1");
  });

  it("devrait retourner les projets triés par date de mise à jour", async () => {
    const result = await projectsController.getAllProjects(testUser1._id);

    expect(result.success).toBe(true);
    // Le dernier créé devrait être en premier
    expect(result.data[0].name).toBe("Project 2");
  });

  it("devrait inclure les projets où l'utilisateur est membre", async () => {
    // Ajouter user2 comme membre d'un projet de user1
    const projects = await Project.find({ owner: testUser1._id });
    await projectsController.addMember(projects[0]._id, testUser2._id, "member");

    const result = await projectsController.getAllProjects(testUser2._id);

    expect(result.success).toBe(true);
    expect(result.data.length).toBeGreaterThanOrEqual(2); // Son projet + celui où il est membre
  });
});

describe("projectsController.getProjectById - Tests d'intégration", () => {
  it("devrait retourner un projet avec les détails complets", async () => {
    const createResult = await projectsController.addProject(
      {
        name: "Detailed Project",
        description: "Full details",
      },
      testUser1._id
    );

    const result = await projectsController.getProjectById(createResult.data._id);

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("Detailed Project");
    expect(result.data.owner.email).toBe("user1@example.com");
    expect(result.data.members[0].user.email).toBe("user1@example.com");
  });

  it("devrait retourner une erreur pour un ID invalide", async () => {
    const result = await projectsController.getProjectById("507f1f77bcf86cd799439011");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });
});

describe("projectsController.updateProject - Tests d'intégration", () => {
  let projectId;

  beforeEach(async () => {
    const result = await projectsController.addProject(
      {
        name: "Original Name",
        description: "Original description",
        status: "active",
        visibility: "private",
      },
      testUser1._id
    );
    projectId = result.data._id;
  });

  it("devrait mettre à jour le nom du projet", async () => {
    const result = await projectsController.updateProject(projectId, {
      name: "Updated Name",
    });

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("Updated Name");
    expect(result.data.description).toBe("Original description"); // Inchangé
  });

  it("devrait mettre à jour plusieurs champs", async () => {
    const result = await projectsController.updateProject(projectId, {
      name: "New Name",
      description: "New description",
      status: "completed",
      visibility: "public",
      tags: ["updated", "tags"],
      color: "#00ff00",
    });

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("New Name");
    expect(result.data.description).toBe("New description");
    expect(result.data.status).toBe("completed");
    expect(result.data.visibility).toBe("public");
    expect(result.data.tags).toEqual(["updated", "tags"]);
    expect(result.data.color).toBe("#00ff00");
  });

  it("ne devrait pas modifier le owner ou les members", async () => {
    const result = await projectsController.updateProject(projectId, {
      name: "Updated",
      owner: testUser2._id, // Ne devrait pas être pris en compte
      members: [], // Ne devrait pas être pris en compte
    });

    expect(result.success).toBe(true);
    expect(result.data.owner._id.toString()).toBe(testUser1._id); // Inchangé
    expect(result.data.members).toHaveLength(1); // Inchangé
  });
});

describe("projectsController.removeProject - Tests d'intégration", () => {
  it("devrait supprimer un projet", async () => {
    const createResult = await projectsController.addProject(
      {
        name: "To Delete",
        description: "Will be deleted",
      },
      testUser1._id
    );

    const deleteResult = await projectsController.removeProject(
      createResult.data._id
    );

    expect(deleteResult.success).toBe(true);
    expect(deleteResult.message).toBe("Project deleted successfully");

    // Vérifier que le projet n'existe plus
    const checkResult = await projectsController.getProjectById(
      createResult.data._id
    );
    expect(checkResult.success).toBe(false);
  });
});

describe("projectsController - Gestion des membres", () => {
  let projectId;

  beforeEach(async () => {
    const result = await projectsController.addProject(
      {
        name: "Team Project",
        description: "Multi-user project",
      },
      testUser1._id
    );
    projectId = result.data._id;
  });

  describe("addMember", () => {
    it("devrait ajouter un membre avec le rôle par défaut", async () => {
      const result = await projectsController.addMember(projectId, testUser2._id);

      expect(result.success).toBe(true);
      expect(result.data.members).toHaveLength(2);
      const newMember = result.data.members.find(
        (m) => m.user._id.toString() === testUser2._id
      );
      expect(newMember.role).toBe("member");
    });

    it("devrait ajouter un membre avec un rôle spécifique", async () => {
      const result = await projectsController.addMember(
        projectId,
        testUser2._id,
        "admin"
      );

      expect(result.success).toBe(true);
      const newMember = result.data.members.find(
        (m) => m.user._id.toString() === testUser2._id
      );
      expect(newMember.role).toBe("admin");
    });

    it("devrait empêcher d'ajouter un membre existant", async () => {
      await projectsController.addMember(projectId, testUser2._id);
      const result = await projectsController.addMember(projectId, testUser2._id);

      expect(result.success).toBe(false);
      expect(result.message).toMatch(/already a member/i);
    });
  });

  describe("removeMember", () => {
    beforeEach(async () => {
      await projectsController.addMember(projectId, testUser2._id);
    });

    it("devrait retirer un membre", async () => {
      const result = await projectsController.removeMember(projectId, testUser2._id);

      expect(result.success).toBe(true);
      expect(result.data.members).toHaveLength(1);
      expect(result.data.members[0].user._id.toString()).toBe(testUser1._id);
    });

    it("devrait empêcher de retirer le propriétaire", async () => {
      const result = await projectsController.removeMember(projectId, testUser1._id);

      expect(result.success).toBe(false);
      expect(result.message).toMatch(/Cannot remove the project owner/i);
    });
  });

  describe("updateMemberRole", () => {
    beforeEach(async () => {
      await projectsController.addMember(projectId, testUser2._id, "member");
    });

    it("devrait mettre à jour le rôle d'un membre", async () => {
      const result = await projectsController.updateMemberRole(
        projectId,
        testUser2._id,
        "admin"
      );

      expect(result.success).toBe(true);
      const updatedMember = result.data.members.find(
        (m) => m.user._id.toString() === testUser2._id
      );
      expect(updatedMember.role).toBe("admin");
    });

    it("devrait empêcher de changer le rôle du propriétaire", async () => {
      const result = await projectsController.updateMemberRole(
        projectId,
        testUser1._id,
        "member"
      );

      expect(result.success).toBe(false);
      expect(result.message).toMatch(/Cannot change owner role/i);
    });

    it("devrait retourner une erreur si le membre n'existe pas", async () => {
      const fakeUserId = "507f1f77bcf86cd799439011";
      const result = await projectsController.updateMemberRole(
        projectId,
        fakeUserId,
        "admin"
      );

      expect(result.success).toBe(false);
      expect(result.message).toBe("Member not found");
    });
  });
});