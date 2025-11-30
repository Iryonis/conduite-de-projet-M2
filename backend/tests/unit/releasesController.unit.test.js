// tests/unit/releasesController.unit.test.js
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock des modèles
vi.mock("../../src/models/releaseModel.js", () => {
  return {
    default: {
      create: vi.fn(),
      findById: vi.fn(),
      findOne: vi.fn(),
      find: vi.fn(),
      findByIdAndUpdate: vi.fn(),
      findByIdAndDelete: vi.fn(),
      syncIndexes: vi.fn().mockResolvedValue(),
    },
  };
});

vi.mock("../../src/models/projectsModel.js", () => {
  return {
    default: {
      findById: vi.fn(),
      findByIdAndUpdate: vi.fn(),
    },
  };
});

import Release from "../../src/models/releaseModel.js";
import Project from "../../src/models/projectsModel.js";
import * as releasesController from "../../src/controllers/releasesController.js";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("releasesController.createRelease - Tests unitaires", () => {
  it("devrait créer une release avec succès", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user123" }],
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      title: "Initial Release",
      description: "First release",
      url: "https://github.com/repo/releases/v1.0.0",
      project: "project123",
      createdBy: "user123",
    };

    Project.findById.mockResolvedValue(mockProject);
    Release.findOne.mockResolvedValue(null); // Pas de version existante
    Release.create.mockResolvedValue(mockRelease);
    Release.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue(mockRelease),
      }),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await releasesController.createRelease(
      {
        projectId: "project123",
        version: "V1.0.0",
        title: "Initial Release",
        description: "First release",
        url: "https://github.com/repo/releases/v1.0.0",
      },
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockRelease);
    expect(Release.create).toHaveBeenCalledWith(
      expect.objectContaining({
        version: "V1.0.0",
        title: "Initial Release",
        project: "project123",
        createdBy: "user123",
      }),
    );
  });

  it("devrait valider le format de version V1.0.0", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    Release.findOne.mockResolvedValue(null);
    Release.create.mockResolvedValue({ _id: "release123" });
    Release.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue({ _id: "release123" }),
      }),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await releasesController.createRelease(
      {
        projectId: "project123",
        version: "V1.0.0",
        title: "Release",
        description: "Description",
      },
      "user123",
    );

    expect(result.success).toBe(true);
  });

  it("devrait valider le format de version v2.5.3", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    Release.findOne.mockResolvedValue(null);
    Release.create.mockResolvedValue({ _id: "release123" });
    Release.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue({ _id: "release123" }),
      }),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await releasesController.createRelease(
      {
        projectId: "project123",
        version: "v2.5.3",
        title: "Release",
        description: "Description",
      },
      "user123",
    );

    expect(result.success).toBe(true);
  });

  it("devrait échouer avec un format de version invalide", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);

    const result1 = await releasesController.createRelease(
      {
        projectId: "project123",
        version: "1.0.0", // Manque le V ou v
        title: "Release",
        description: "Description",
      },
      "user123",
    );

    expect(result1.success).toBe(false);
    expect(result1.message).toMatch(/Invalid version format/i);

    const result2 = await releasesController.createRelease(
      {
        projectId: "project123",
        version: "V1.0", // Format incomplet
        title: "Release",
        description: "Description",
      },
      "user123",
    );

    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/Invalid version format/i);
  });

  it("devrait échouer si le projet n'existe pas", async () => {
    Project.findById.mockResolvedValue(null);

    const result = await releasesController.createRelease(
      {
        projectId: "nonexistent",
        version: "V1.0.0",
        title: "Release",
        description: "Description",
      },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });

  it("devrait échouer si l'utilisateur n'est ni owner ni membre", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);

    const result = await releasesController.createRelease(
      {
        projectId: "project123",
        version: "V1.0.0",
        title: "Release",
        description: "Description",
      },
      "user456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Only project owner or members/i);
  });

  it("devrait échouer si la version existe déjà pour ce projet", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const existingRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    Project.findById.mockResolvedValue(mockProject);
    Release.findOne.mockResolvedValue(existingRelease);

    const result = await releasesController.createRelease(
      {
        projectId: "project123",
        version: "V1.0.0",
        title: "Duplicate Release",
        description: "Description",
      },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already exists/i);
  });

  it("devrait mettre test à false après création", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    Release.findOne.mockResolvedValue(null);
    Release.create.mockResolvedValue({ _id: "release123" });
    Release.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue({ _id: "release123" }),
      }),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    await releasesController.createRelease(
      {
        projectId: "project123",
        version: "V1.0.0",
        title: "Release",
        description: "Description",
      },
      "user123",
    );

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      "project123",
      { test: false },
    );
  });
});

describe("releasesController.updateRelease - Tests unitaires", () => {
  it("devrait mettre à jour une release", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user123" }],
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      title: "Original Title",
      project: "project123",
    };

    const mockUpdatedRelease = {
      _id: "release123",
      version: "V1.0.0",
      title: "Updated Title",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);
    Release.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue(mockUpdatedRelease),
      }),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await releasesController.updateRelease(
      "release123",
      { title: "Updated Title" },
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockUpdatedRelease);
  });

  it("devrait filtrer les champs modifiables", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);
    Release.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue({}),
      }),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    await releasesController.updateRelease(
      "release123",
      {
        title: "New Title",
        project: "newproject",
        createdBy: "newuser",
      },
      "user123",
    );

    expect(Release.findByIdAndUpdate).toHaveBeenCalledWith(
      "release123",
      expect.objectContaining({ title: "New Title" }),
      expect.anything(),
    );

    expect(Release.findByIdAndUpdate).not.toHaveBeenCalledWith(
      "release123",
      expect.objectContaining({ project: expect.anything() }),
      expect.anything(),
    );
  });

  it("devrait valider le nouveau format de version si version change", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);

    const result = await releasesController.updateRelease(
      "release123",
      { version: "invalid-version" },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid version format/i);
  });

  it("devrait échouer si la nouvelle version existe déjà", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    const existingRelease = {
      _id: "release456",
      version: "V2.0.0",
      project: "project123",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);
    Release.findOne.mockResolvedValue(existingRelease);

    const result = await releasesController.updateRelease(
      "release123",
      { version: "V2.0.0" },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already exists/i);
  });

  it("devrait échouer si la release n'existe pas", async () => {
    Release.findById.mockResolvedValue(null);

    const result = await releasesController.updateRelease(
      "nonexistent",
      { title: "Updated" },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("devrait mettre test à false après modification", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);
    Release.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue({}),
      }),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    await releasesController.updateRelease(
      "release123",
      { title: "Updated" },
      "user123",
    );

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      "project123",
      { test: false },
    );
  });
});

describe("releasesController.deleteRelease - Tests unitaires", () => {
  it("devrait supprimer une release", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);
    Release.findByIdAndDelete.mockResolvedValue(mockRelease);
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await releasesController.deleteRelease(
      "release123",
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.message).toBe("Release deleted successfully");
    expect(Release.findByIdAndDelete).toHaveBeenCalledWith("release123");
  });

  it("devrait échouer si la release n'existe pas", async () => {
    Release.findById.mockResolvedValue(null);

    const result = await releasesController.deleteRelease(
      "nonexistent",
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("devrait échouer si l'utilisateur n'est pas owner", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);

    const result = await releasesController.deleteRelease(
      "release123",
      "user456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Only the project owner/i);
  });

  it("devrait mettre test à false après suppression", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
    };

    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      project: "project123",
    };

    Release.findById.mockResolvedValue(mockRelease);
    Project.findById.mockResolvedValue(mockProject);
    Release.findByIdAndDelete.mockResolvedValue(mockRelease);
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    await releasesController.deleteRelease("release123", "user123");

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      "project123",
      { test: false },
    );
  });
});

describe("releasesController.getProjectReleases - Tests unitaires", () => {
  it("devrait retourner toutes les releases d'un projet", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockReleases = [
      { _id: "release1", version: "V1.0.0", title: "Release 1" },
      { _id: "release2", version: "V2.0.0", title: "Release 2" },
    ];

    Project.findById.mockResolvedValue(mockProject);
    Release.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue(mockReleases),
        }),
      }),
    });

    const result = await releasesController.getProjectReleases(
      "project123",
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockReleases);
    expect(result.total).toBe(2);
  });

  it("devrait filtrer par version", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    Release.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue([]),
        }),
      }),
    });

    await releasesController.getProjectReleases("project123", "user123", {
      version: "V1.0.0",
    });

    expect(Release.find).toHaveBeenCalledWith(
      expect.objectContaining({ version: "V1.0.0" }),
    );
  });

  it("devrait trier par date descendant par défaut", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    const sortMock = vi.fn().mockResolvedValue([]);
    Release.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: sortMock,
        }),
      }),
    });

    await releasesController.getProjectReleases("project123", "user123");

    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it("devrait trier par version", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    const sortMock = vi.fn().mockResolvedValue([]);
    Release.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: sortMock,
        }),
      }),
    });

    await releasesController.getProjectReleases("project123", "user123", {
      sortBy: "version",
      order: "asc",
    });

    expect(sortMock).toHaveBeenCalledWith({ version: 1 });
  });

  it("devrait échouer si le projet n'existe pas", async () => {
    Project.findById.mockResolvedValue(null);

    const result = await releasesController.getProjectReleases(
      "nonexistent",
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });

  it("devrait échouer si l'utilisateur n'est ni owner ni membre", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);

    const result = await releasesController.getProjectReleases(
      "project123",
      "user456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/don't have access/i);
  });
});

describe("releasesController.getReleaseById - Tests unitaires", () => {
  it("devrait retourner une release par ID", async () => {
    const mockRelease = {
      _id: "release123",
      version: "V1.0.0",
      title: "Test Release",
      project: { _id: "project123" },
    };

    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Release.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue(mockRelease),
      }),
    });
    Project.findById.mockResolvedValue(mockProject);

    const result = await releasesController.getReleaseById(
      "release123",
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockRelease);
  });

  it("devrait échouer si la release n'existe pas", async () => {
    Release.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue(null),
      }),
    });

    const result = await releasesController.getReleaseById(
      "nonexistent",
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("devrait échouer si l'utilisateur n'a pas accès", async () => {
    const mockRelease = {
      _id: "release123",
      project: { _id: "project123" },
    };

    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
    };

    Release.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockResolvedValue(mockRelease),
      }),
    });
    Project.findById.mockResolvedValue(mockProject);

    const result = await releasesController.getReleaseById(
      "release123",
      "user456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/don't have access/i);
  });
});