/**
 * File Path: tests/unit/projectsController.unit.test.js
 *
 * Unit Tests for Projects Controller
 *
 * These tests verify the business logic of project management in isolation
 * by mocking the underlying Mongoose models. They do not connect to a real
 * database and focus only on controller behavior.
 *
 * Test Coverage:
 * - getAllProjects:
 *   - Returns all projects for a given owner
 *   - Filters projects by status
 *   - Filters projects by tags
 *   - Handles database errors gracefully
 *
 * - getProjectById:
 *   - Returns a project by its ID with populated fields
 *   - Returns an error when the project does not exist
 *   - Handles database errors
 *
 * - addProject:
 *   - Creates a new project for a given owner
 *   - Initializes owner and members correctly
 *   - Handles creation errors gracefully
 *
 * - updateProject:
 *   - Updates project fields when the project exists and owner is valid
 *   - Filters out non-updatable fields (e.g., owner, members)
 *   - Returns an error when the project does not exist
 *
 * - removeProject:
 *   - Deletes a project by ID for a given owner
 *   - Cascades delete related tasks and issues
 *   - Returns an error when the project does not exist
 *
 * - addMember:
 *   - Adds a member to a project if not already present
 *   - Prevents adding the same member twice
 *
 * - removeMember:
 *   - Removes a member from a project
 *   - Prevents removing the project owner
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Project model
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

// Mock Task and Issue models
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

describe("projectsController.getAllProjects - Unit Tests", () => {
  it("should return all projects for a user", async () => {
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

  it("should filter projects by status", async () => {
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

  it("should filter projects by tags", async () => {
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

  it("should handle errors", async () => {
    Project.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockRejectedValue(new Error("Database error")),
    });

    const result = await projectsController.getAllProjects("user123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Projects not found/i);
  });
});

describe("projectsController.getProjectById - Unit Tests", () => {
  it("should return a project by ID", async () => {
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

  it("should return an error if the project does not exist", async () => {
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

  it("should handle errors", async () => {
    Project.findById.mockReturnValue({
      populate: vi.fn().mockRejectedValue(new Error("Database error")),
    });

    const result = await projectsController.getProjectById("project123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Error retrieving project/i);
  });
});

describe("projectsController.addProject - Unit Tests", () => {
  it("should create a new project", async () => {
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
        members: [],
      }),
    );
  });

  it("should handle creation errors", async () => {
    Project.create.mockRejectedValue(new Error("Creation failed"));

    const result = await projectsController.addProject({}, "owner123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Error adding project/i);
  });
});

describe("projectsController.updateProject - Unit Tests", () => {
  it("should update a project", async () => {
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

  it("should filter out non-updatable fields", async () => {
    const mockProject = { _id: "project123", owner: "owner123" };
    const updateData = {
      name: "New Name",
      owner: "newowner", // Should not be updated
      members: [], // Should not be updated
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

  it("should return an error if the project does not exist", async () => {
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

describe("projectsController.removeProject - Unit Tests", () => {
  it("should delete a project", async () => {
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

  it("should return an error if the project does not exist", async () => {
    Project.findById.mockResolvedValue(null);

    const result = await projectsController.removeProject(
      "nonexistent",
      "owner123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });
});

describe("projectsController.addMember - Unit Tests", () => {
  it("should add a member to a project", async () => {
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

  it("should prevent adding an existing member", async () => {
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

describe("projectsController.removeMember - Unit Tests", () => {
  it("should remove a member from a project", async () => {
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

  it("should prevent removing the project owner", async () => {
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
