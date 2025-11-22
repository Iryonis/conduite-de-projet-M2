// tests/unit/projectsController.unit.test.js
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock du modèle Project
vi.mock("../../src/models/projectsModel.js", () => {
  return {
    default: {
      find: vi.fn(),
      findById: vi.fn(),
      create: vi.fn(),
      findByIdAndUpdate: vi.fn(),
      findByIdAndDelete: vi.fn(),
    },
  };
});

// Mock des modèles Task et Issue
vi.mock("../../src/models/tasksModel.js", () => {
  return {
    default: {
      deleteMany: vi.fn(),
    },
  };
});

vi.mock("../../src/models/issuesModel.js", () => {
  return {
    default: {
      deleteMany: vi.fn(),
    },
  };
});

import Project from "../../src/models/projectsModel.js";
import Task from "../../src/models/tasksModel.js";
import Issue from "../../src/models/issuesModel.js";
import * as projectsController from "../../src/controllers/projectsController.js";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("projectsController.getAllProjects - Tests unitaires", () => {
  it("devrait retourner tous les projets d'un utilisateur", async () => {
    const mockProjects = [
      { _id: "1", name: "Project 1", owner: "user123" },
      { _id: "2", name: "Project 2", owner: "user123" },
    ];

    Project.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockResolvedValue(mockProjects),
    });

    const result = await projectsController.getAllProjects("user123");

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockProjects);
    expect(result.total).toBe(2);
  });

  it("devrait filtrer par statut", async () => {
    const mockProjects = [
      { _id: "1", name: "Active Project", status: "active" },
    ];

    Project.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockResolvedValue(mockProjects),
    });

    const result = await projectsController.getAllProjects("user123", {
      status: "active",
    });

    expect(result.success).toBe(true);
    expect(Project.find).toHaveBeenCalledWith(
      expect.objectContaining({ status: "active" }),
    );
  });

  it("devrait filtrer par tags", async () => {
    Project.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockResolvedValue([]),
    });

    await projectsController.getAllProjects("user123", {
      tags: ["javascript", "react"],
    });

    expect(Project.find).toHaveBeenCalledWith(
      expect.objectContaining({ tags: { $in: ["javascript", "react"] } }),
    );
  });

  it("devrait gérer les erreurs", async () => {
    Project.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockRejectedValue(new Error("Database error")),
    });

    const result = await projectsController.getAllProjects("user123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Projects not found/i);
  });
});

describe("projectsController.getProjectById - Tests unitaires", () => {
  it("devrait retourner un projet par ID", async () => {
    const mockProject = { _id: "project123", name: "Test Project" };

    const populateChain = {
      populate: vi.fn().mockResolvedValue(mockProject),
    };

    Project.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue(populateChain),
    });

    const result = await projectsController.getProjectById("project123");

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockProject);
    expect(Project.findById).toHaveBeenCalledWith("project123");
  });

  it("devrait retourner une erreur si le projet n'existe pas", async () => {
    const populateChain = {
      populate: vi.fn().mockResolvedValue(null),
    };

    Project.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue(populateChain),
    });

    const result = await projectsController.getProjectById("nonexistent");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });

  it("devrait gérer les erreurs", async () => {
    Project.findById.mockReturnValue({
      populate: vi.fn().mockRejectedValue(new Error("Database error")),
    });

    const result = await projectsController.getProjectById("project123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Error retrieving project/i);
  });
});

describe("projectsController.addProject - Tests unitaires", () => {
  it("devrait créer un nouveau projet", async () => {
    const projectData = {
      name: "New Project",
      description: "Description",
    };

    const mockCreatedProject = { _id: "newproject123", ...projectData };

    const populateChain = {
      populate: vi.fn().mockResolvedValue(mockCreatedProject),
    };

    Project.create.mockResolvedValue(mockCreatedProject);
    Project.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue(populateChain),
    });

    const result = await projectsController.addProject(projectData, "owner123");

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockCreatedProject);
    expect(Project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ...projectData,
        owner: "owner123",
        members: expect.arrayContaining([
          expect.objectContaining({
            user: "owner123",
          }),
        ]),
      }),
    );
  });

  it("devrait gérer les erreurs de création", async () => {
    Project.create.mockRejectedValue(new Error("Creation failed"));

    const result = await projectsController.addProject({}, "owner123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Error adding project/i);
  });
});

describe("projectsController.updateProject - Tests unitaires", () => {
  it("devrait mettre à jour un projet", async () => {
    const mockProject = { _id: "project123", owner: "owner123" };
    const updateData = { name: "Updated Name", status: "completed" };
    const mockUpdatedProject = { _id: "project123", ...updateData };

    Project.findById.mockResolvedValue(mockProject);

    const populateChain = {
      populate: vi.fn().mockResolvedValue(mockUpdatedProject),
    };

    Project.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue(populateChain),
    });

    const result = await projectsController.updateProject(
      "project123",
      updateData,
      "owner123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockUpdatedProject);
  });

  it("devrait filtrer les champs non modifiables", async () => {
    const mockProject = { _id: "project123", owner: "owner123" };
    const updateData = {
      name: "New Name",
      owner: "newowner", // Ne devrait pas être modifié
      members: [], // Ne devrait pas être modifié
    };

    Project.findById.mockResolvedValue(mockProject);

    const populateChain = {
      populate: vi.fn().mockResolvedValue({ _id: "project123" }),
    };

    Project.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue(populateChain),
    });

    await projectsController.updateProject(
      "project123",
      updateData,
      "owner123",
    );

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      "project123",
      expect.not.objectContaining({ owner: expect.anything() }),
      expect.anything(),
    );
  });

  it("devrait retourner une erreur si le projet n'existe pas", async () => {
    Project.findById.mockResolvedValue(null);

    const result = await projectsController.updateProject(
      "nonexistent",
      {},
      "owner123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });
});

describe("projectsController.removeProject - Tests unitaires", () => {
  it("devrait supprimer un projet", async () => {
    const mockProject = {
      _id: "project123",
      name: "To Delete",
      owner: "owner123",
    };

    Project.findById.mockResolvedValue(mockProject);
    Task.deleteMany.mockResolvedValue({ deletedCount: 5 });
    Issue.deleteMany.mockResolvedValue({ deletedCount: 3 });
    Project.findByIdAndDelete.mockResolvedValue(mockProject);

    const result = await projectsController.removeProject(
      "project123",
      "owner123",
    );

    expect(result.success).toBe(true);
    expect(result.message).toBe("Project deleted successfully");
    expect(result.data).toEqual(mockProject);
  });

  it("devrait retourner une erreur si le projet n'existe pas", async () => {
    Project.findById.mockResolvedValue(null);

    const result = await projectsController.removeProject(
      "nonexistent",
      "owner123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });
});

describe("projectsController.addMember - Tests unitaires", () => {
  it("devrait ajouter un membre à un projet", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
      save: vi.fn().mockResolvedValue(true),
    };

    const populateChain = {
      populate: vi
        .fn()
        .mockResolvedValue({ ...mockProject, members: [{ user: "user123" }] }),
    };

    Project.findById.mockResolvedValueOnce(mockProject).mockReturnValueOnce({
      populate: vi.fn().mockReturnValue(populateChain),
    });

    const result = await projectsController.addMember(
      "project123",
      "user123",
      "owner123",
    );

    expect(result.success).toBe(true);
    expect(mockProject.save).toHaveBeenCalled();
  });

  it("devrait empêcher d'ajouter un membre existant", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user123" }],
    };

    Project.findById.mockResolvedValue(mockProject);

    const result = await projectsController.addMember(
      "project123",
      "user123",
      "owner123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already a member/i);
  });
});

describe("projectsController.removeMember - Tests unitaires", () => {
  it("devrait retirer un membre d'un projet", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "member456" }],
      save: vi.fn().mockResolvedValue(true),
    };

    const populateChain = {
      populate: vi.fn().mockResolvedValue({ ...mockProject, members: [] }),
    };

    Project.findById.mockResolvedValueOnce(mockProject).mockReturnValueOnce({
      populate: vi.fn().mockReturnValue(populateChain),
    });

    const result = await projectsController.removeMember(
      "project123",
      "member456",
      "owner123",
    );

    expect(result.success).toBe(true);
    expect(mockProject.save).toHaveBeenCalled();
  });

  it("devrait empêcher de retirer le propriétaire", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "owner123" }],
    };

    Project.findById.mockResolvedValue(mockProject);

    const result = await projectsController.removeMember(
      "project123",
      "owner123",
      "owner123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Cannot remove the project owner/i);
  });
});
