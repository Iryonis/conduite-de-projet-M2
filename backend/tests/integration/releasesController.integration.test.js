// tests/integration/releasesController.integration.test.js

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import Release from "../../src/models/releaseModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as releasesController from "../../src/controllers/releasesController.js";
import * as authController from "../../src/controllers/authController.js";
import * as projectsController from "../../src/controllers/projectsController.js";

let testUser1, testUser2, testProject1, testProject2;

beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
  await Release.syncIndexes?.();
});

afterAll(async () => {
  await closeTestDB();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
  await Release.deleteMany({});

  // Créer les utilisateurs tests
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

  // Créer les projets tests
  const project1Result = await projectsController.addProject(
    {
      name: "Test Project 1",
      description: "For testing releases",
    },
    testUser1._id,
  );
  testProject1 = project1Result.data;

  const project2Result = await projectsController.addProject(
    {
      name: "Test Project 2",
      description: "Second test project",
    },
    testUser2._id,
  );
  testProject2 = project2Result.data;
});

describe("releasesController.createRelease - Tests d'intégration", () => {
  it("devrait créer une release avec tous les champs", async () => {
    const releaseData = {
      projectId: testProject1._id,
      version: "V1.0.0",
      title: "Initial Release",
      description: "First stable release with core features",
      url: "https://github.com/user/repo/releases/tag/v1.0.0",
    };

    const result = await releasesController.createRelease(
      releaseData,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.version).toBe("V1.0.0");
    expect(result.data.title).toBe("Initial Release");
    expect(result.data.description).toBe(
      "First stable release with core features",
    );
    expect(result.data.url).toBe(
      "https://github.com/user/repo/releases/tag/v1.0.0",
    );
    expect(result.data.project._id.toString()).toBe(
      testProject1._id.toString(),
    );
    expect(result.data.createdBy._id.toString()).toBe(
      testUser1._id.toString(),
    );

    // Vérifier dans la BD
    const releaseInDb = await Release.findById(result.data._id);
    expect(releaseInDb).toBeTruthy();
    expect(releaseInDb.version).toBe("V1.0.0");
  });

  it("devrait créer une release avec les champs minimaux", async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "v1.0.0",
        title: "Simple Release",
        description: "Basic release",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.version).toBe("v1.0.0");
    expect(result.data.title).toBe("Simple Release");
  });

  it("devrait accepter le format V majuscule", async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V2.3.1",
        title: "Version 2.3.1",
        description: "Update",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.version).toBe("V2.3.1");
  });

  it("devrait accepter le format v minuscule", async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "v2.3.1",
        title: "Version 2.3.1",
        description: "Update",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.version).toBe("v2.3.1");
  });

  it("devrait rejeter un format de version invalide sans V/v", async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "1.0.0",
        title: "Release",
        description: "Description",
      },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid version format/i);
  });

  it("devrait rejeter un format de version incomplet", async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0",
        title: "Release",
        description: "Description",
      },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid version format/i);
  });

  it("devrait échouer si le projet n'existe pas", async () => {
    const result = await releasesController.createRelease(
      {
        projectId: "507f1f77bcf86cd799439011",
        version: "V1.0.0",
        title: "Release",
        description: "Description",
      },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });

  it("devrait échouer si l'utilisateur n'est ni owner ni membre", async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Unauthorized Release",
        description: "Should fail",
      },
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Only project owner or members/i);
  });

  it("devrait permettre à un membre de créer une release", async () => {
    // Ajouter user2 comme membre du projet
    await projectsController.addMember(
      testProject1._id,
      testUser2._id,
      testUser1._id,
    );

    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Member Release",
        description: "Created by member",
      },
      testUser2._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.createdBy._id.toString()).toBe(testUser2._id.toString());
  });

  it("devrait empêcher les versions en double pour un même projet", async () => {
    await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "First Release",
        description: "Description",
      },
      testUser1._id,
    );

    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Duplicate Release",
        description: "Description",
      },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already exists/i);
  });

  it("devrait permettre la même version pour des projets différents", async () => {
    const result1 = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Project 1 Release",
        description: "Description",
      },
      testUser1._id,
    );

    const result2 = await releasesController.createRelease(
      {
        projectId: testProject2._id,
        version: "V1.0.0",
        title: "Project 2 Release",
        description: "Description",
      },
      testUser2._id,
    );

    expect(result1.success).toBe(true);
    expect(result2.success).toBe(true);
    expect(result1.data.project._id.toString()).not.toBe(
      result2.data.project._id.toString(),
    );
  });

  it("devrait mettre test à false après création", async () => {
    // Mettre test à true d'abord
    await projectsController.updateTestStatus(
      testProject1._id,
      true,
      testUser1._id,
    );

    await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Release",
        description: "Description",
      },
      testUser1._id,
    );

    const updatedProject = await Project.findById(testProject1._id);
    expect(updatedProject.test).toBe(false);
  });
});

describe("releasesController.updateRelease - Tests d'intégration", () => {
  let releaseId;

  beforeEach(async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Original Title",
        description: "Original description",
        url: "https://github.com/original",
      },
      testUser1._id,
    );
    releaseId = result.data._id;
  });

  it("devrait mettre à jour le titre de la release", async () => {
    const result = await releasesController.updateRelease(
      releaseId,
      { title: "Updated Title" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Updated Title");
    expect(result.data.description).toBe("Original description");
  });

  it("devrait mettre à jour plusieurs champs", async () => {
    const result = await releasesController.updateRelease(
      releaseId,
      {
        title: "New Title",
        description: "New description",
        url: "https://github.com/new",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("New Title");
    expect(result.data.description).toBe("New description");
    expect(result.data.url).toBe("https://github.com/new");
  });

  it("devrait mettre à jour la version si valide", async () => {
    const result = await releasesController.updateRelease(
      releaseId,
      { version: "V2.0.0" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.version).toBe("V2.0.0");
  });

  it("devrait rejeter une mise à jour avec format de version invalide", async () => {
    const result = await releasesController.updateRelease(
      releaseId,
      { version: "2.0.0" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid version format/i);
  });

  it("devrait échouer si la nouvelle version existe déjà", async () => {
    // Créer une autre release avec V2.0.0
    await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V2.0.0",
        title: "Version 2",
        description: "Description",
      },
      testUser1._id,
    );

    // Tenter de mettre à jour la première release avec V2.0.0
    const result = await releasesController.updateRelease(
      releaseId,
      { version: "V2.0.0" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already exists/i);
  });

  it("devrait échouer si la release n'existe pas", async () => {
    const result = await releasesController.updateRelease(
      "507f1f77bcf86cd799439011",
      { title: "Updated" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("devrait mettre test à false après modification", async () => {
    await projectsController.updateTestStatus(
      testProject1._id,
      true,
      testUser1._id,
    );

    await releasesController.updateRelease(
      releaseId,
      { title: "Updated" },
      testUser1._id,
    );

    const updatedProject = await Project.findById(testProject1._id);
    expect(updatedProject.test).toBe(false);
  });
});

describe("releasesController.deleteRelease - Tests d'intégration", () => {
  let releaseId;

  beforeEach(async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "To Delete",
        description: "Will be deleted",
      },
      testUser1._id,
    );
    releaseId = result.data._id;
  });

  it("devrait supprimer une release (owner)", async () => {
    const result = await releasesController.deleteRelease(
      releaseId,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.message).toBe("Release deleted successfully");

    // Vérifier que la release n'existe plus
    const releaseInDb = await Release.findById(releaseId);
    expect(releaseInDb).toBeNull();
  });

  it("devrait échouer si un membre tente de supprimer", async () => {
    // Ajouter user2 comme membre
    await projectsController.addMember(
      testProject1._id,
      testUser2._id,
      testUser1._id,
    );

    const result = await releasesController.deleteRelease(
      releaseId,
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Only the project owner/i);
  });

  it("devrait échouer si la release n'existe pas", async () => {
    const result = await releasesController.deleteRelease(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("devrait mettre test à false après suppression", async () => {
    await projectsController.updateTestStatus(
      testProject1._id,
      true,
      testUser1._id,
    );

    await releasesController.deleteRelease(releaseId, testUser1._id);

    const updatedProject = await Project.findById(testProject1._id);
    expect(updatedProject.test).toBe(false);
  });
});

describe("releasesController.getProjectReleases - Tests d'intégration", () => {
  beforeEach(async () => {
    // Créer plusieurs releases
    await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Release 1.0.0",
        description: "First release",
      },
      testUser1._id,
    );

    await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V2.0.0",
        title: "Release 2.0.0",
        description: "Second release",
      },
      testUser1._id,
    );

    await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "v3.0.0",
        title: "Release 3.0.0",
        description: "Third release",
      },
      testUser1._id,
    );
  });

  it("devrait retourner toutes les releases d'un projet", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
    expect(result.total).toBe(3);
  });

  it("devrait filtrer par version", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { version: "V1.0.0" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].version).toBe("V1.0.0");
  });

  it("devrait trier par date descendant par défaut", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    // La plus récente devrait être en premier
    expect(result.data[0].version).toBe("v3.0.0");
  });

  it("devrait trier par date ascendant", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { sortBy: "date", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].version).toBe("V1.0.0");
  });

  it("devrait trier par version", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { sortBy: "version", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].version).toBe("V1.0.0");
  });

  it("devrait trier par titre", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { sortBy: "title", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].title).toBe("Release 1.0.0");
  });

  it("devrait échouer si le projet n'existe pas", async () => {
    const result = await releasesController.getProjectReleases(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });

  it("devrait échouer si l'utilisateur n'a pas accès au projet", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/don't have access/i);
  });
});

describe("releasesController.getReleaseById - Tests d'intégration", () => {
  let releaseId;

  beforeEach(async () => {
    const result = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Detailed Release",
        description: "Full details",
        url: "https://github.com/repo/releases/v1.0.0",
      },
      testUser1._id,
    );
    releaseId = result.data._id;
  });

  it("devrait retourner une release avec tous les détails", async () => {
    const result = await releasesController.getReleaseById(
      releaseId,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.version).toBe("V1.0.0");
    expect(result.data.title).toBe("Detailed Release");
    expect(result.data.project.name).toBe("Test Project 1");
    expect(result.data.createdBy.email).toBe("user1@example.com");
  });

  it("devrait échouer si la release n'existe pas", async () => {
    const result = await releasesController.getReleaseById(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("devrait échouer si l'utilisateur n'a pas accès", async () => {
    const result = await releasesController.getReleaseById(
      releaseId,
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/don't have access/i);
  });
});

describe("Scénarios complexes avec releases", () => {
  it("devrait permettre de créer plusieurs releases pour un projet", async () => {
    const versions = ["V1.0.0", "V1.1.0", "V1.2.0", "V2.0.0", "V2.1.0"];

    for (const version of versions) {
      const result = await releasesController.createRelease(
        {
          projectId: testProject1._id,
          version: version,
          title: `Release ${version}`,
          description: `Release for version ${version}`,
        },
        testUser1._id,
      );

      expect(result.success).toBe(true);
    }

    const allReleases = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
    );

    expect(allReleases.data).toHaveLength(5);
  });

  it("devrait gérer le cycle de vie complet d'une release", async () => {
    // Créer la release
    const createResult = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Initial Release",
        description: "First version",
      },
      testUser1._id,
    );
    const releaseId = createResult.data._id;

    expect(createResult.success).toBe(true);

    // Mettre à jour la release
    const updateResult = await releasesController.updateRelease(
      releaseId,
      {
        title: "Initial Stable Release",
        description: "Updated description with more details",
        url: "https://github.com/repo/releases/v1.0.0",
      },
      testUser1._id,
    );

    expect(updateResult.success).toBe(true);
    expect(updateResult.data.title).toBe("Initial Stable Release");

    // Récupérer la release
    const getResult = await releasesController.getReleaseById(
      releaseId,
      testUser1._id,
    );

    expect(getResult.success).toBe(true);
    expect(getResult.data.url).toBe("https://github.com/repo/releases/v1.0.0");

    // Supprimer la release
    const deleteResult = await releasesController.deleteRelease(
      releaseId,
      testUser1._id,
    );

    expect(deleteResult.success).toBe(true);

    // Vérifier que la release n'existe plus
    const checkResult = await releasesController.getReleaseById(
      releaseId,
      testUser1._id,
    );

    expect(checkResult.success).toBe(false);
  });

  it("devrait gérer correctement les permissions owner vs member", async () => {
    // Ajouter user2 comme membre
    await projectsController.addMember(
      testProject1._id,
      testUser2._id,
      testUser1._id,
    );

    // Member peut créer
    const createResult = await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V1.0.0",
        title: "Member Release",
        description: "Created by member",
      },
      testUser2._id,
    );
    expect(createResult.success).toBe(true);
    const releaseId = createResult.data._id;

    // Member peut mettre à jour
    const updateResult = await releasesController.updateRelease(
      releaseId,
      { title: "Updated by Member" },
      testUser2._id,
    );
    expect(updateResult.success).toBe(true);

    // Member ne peut PAS supprimer
    const deleteResult = await releasesController.deleteRelease(
      releaseId,
      testUser2._id,
    );
    expect(deleteResult.success).toBe(false);
    expect(deleteResult.message).toMatch(/Only the project owner/i);

    // Owner peut supprimer
    const ownerDeleteResult = await releasesController.deleteRelease(
      releaseId,
      testUser1._id,
    );
    expect(ownerDeleteResult.success).toBe(true);
  });
});