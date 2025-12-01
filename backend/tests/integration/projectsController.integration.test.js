/**
 * File Path: tests/integration/projectsController.integration.test.js
 *
 * This file contains integration tests for the projects controller.
 * It covers:
 *  - Creating projects (addProject)
 *  - Fetching all projects for a user with filters and sorting (getAllProjects)
 *  - Fetching a project by id with populated details (getProjectById)
 *  - Updating projects (updateProject)
 *  - Removing projects (removeProject)
 *  - Managing project members (addMember, removeMember)
 *
 * The tests run against an in-memory MongoDB instance to simulate
 * real database behavior without touching a production database.
 */

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as projectsController from "../../src/controllers/projectsController.js";
import * as authController from "../../src/controllers/authController.js";

let testUser1, testUser2;

/**
 * Global setup:
 *  - Connect to the in-memory test database
 *  - Sync indexes for User and Project models
 */
beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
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
 *  - Create two test users
 */
beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});

  // Create test users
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

/**
 * ======================================================================
 * projectsController.addProject - Integration Tests
 * ======================================================================
 */
describe("projectsController.addProject - Integration Tests", () => {
  it("should create a project with an owner and initial member state", async () => {
    const projectData = {
      name: "My First Project",
      description: "A test project",
      status: "active",
    };

    const result = await projectsController.addProject(
      projectData,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("My First Project");
    expect(result.data.owner._id.toString()).toBe(testUser1._id.toString());
    expect(result.data.members).toHaveLength(0);

    // Verify in the database
    const projectInDb = await Project.findById(result.data._id);
    expect(projectInDb).toBeTruthy();
    expect(projectInDb.name).toBe("My First Project");
  });

  it("should create a project with default values applied", async () => {
    const result = await projectsController.addProject(
      {
        name: "Minimal Project",
        description: "Just the basics",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("active");
  });

  it("should create a project with tags", async () => {
    const result = await projectsController.addProject(
      {
        name: "Tagged Project",
        description: "With tags",
        tags: ["javascript", "react", "node"],
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.tags).toEqual(["javascript", "react", "node"]);
  });
});

/**
 * ======================================================================
 * projectsController.getAllProjects - Integration Tests
 * ======================================================================
 */
describe("projectsController.getAllProjects - Integration Tests", () => {
  beforeEach(async () => {
    // Create several projects
    await projectsController.addProject(
      {
        name: "Project 1",
        description: "User 1's project",
        status: "active",
        tags: ["tag1"],
      },
      testUser1._id,
    );

    await projectsController.addProject(
      {
        name: "Project 2",
        description: "User 1's second project",
        status: "completed",
        tags: ["tag2"],
      },
      testUser1._id,
    );

    await projectsController.addProject(
      {
        name: "Project 3",
        description: "User 2's project",
        status: "active",
      },
      testUser2._id,
    );
  });

  it("should return all projects for a user", async () => {
    const result = await projectsController.getAllProjects(testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(2);
    expect(result.total).toBe(2);
  });

  it("should filter projects by status", async () => {
    const result = await projectsController.getAllProjects(testUser1._id, {
      status: "active",
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe("Project 1");
  });

  it("should filter projects by tags", async () => {
    const result = await projectsController.getAllProjects(testUser1._id, {
      tags: ["tag1"],
    });

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].name).toBe("Project 1");
  });

  it("should return projects sorted by last updated date", async () => {
    const result = await projectsController.getAllProjects(testUser1._id);

    expect(result.success).toBe(true);
    // The last created/updated project should come first
    expect(result.data[0].name).toBe("Project 2");
  });

  it("should include projects where the user is a member", async () => {
    // Add user2 as a member of one of user1's projects
    const projects = await Project.find({ owner: testUser1._id });
    await projectsController.addMember(
      projects[0]._id,
      testUser2._id,
      testUser1._id,
    );

    const result = await projectsController.getAllProjects(testUser2._id);

    expect(result.success).toBe(true);
    // At least: their own project + project where they are a member
    expect(result.data.length).toBeGreaterThanOrEqual(2);
  });
});

/**
 * ======================================================================
 * projectsController.getProjectById - Integration Tests
 * ======================================================================
 */
describe("projectsController.getProjectById - Integration Tests", () => {
  it("should return a project with full details", async () => {
    const createResult = await projectsController.addProject(
      {
        name: "Detailed Project",
        description: "Full details",
      },
      testUser1._id,
    );

    const result = await projectsController.getProjectById(
      createResult.data._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("Detailed Project");
    expect(result.data.owner.email).toBe("user1@example.com");
    expect(result.data.members).toHaveLength(0);
  });

  it("should return an error for an invalid project id", async () => {
    const result = await projectsController.getProjectById(
      "507f1f77bcf86cd799439011",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });
});

/**
 * ======================================================================
 * projectsController.updateProject - Integration Tests
 * ======================================================================
 */
describe("projectsController.updateProject - Integration Tests", () => {
  let projectId;

  beforeEach(async () => {
    const result = await projectsController.addProject(
      {
        name: "Original Name",
        description: "Original description",
        status: "active",
      },
      testUser1._id,
    );
    projectId = result.data._id;
  });

  it("should update the project name", async () => {
    const result = await projectsController.updateProject(
      projectId,
      {
        name: "Updated Name",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("Updated Name");
    // Description should remain unchanged
    expect(result.data.description).toBe("Original description");
  });

  it("should update multiple project fields", async () => {
    const result = await projectsController.updateProject(
      projectId,
      {
        name: "New Name",
        description: "New description",
        status: "completed",
        tags: ["updated", "tags"],
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.name).toBe("New Name");
    expect(result.data.description).toBe("New description");
    expect(result.data.status).toBe("completed");
    expect(result.data.tags).toEqual(["updated", "tags"]);
  });

  it("should not modify owner or members when updating a project", async () => {
    const result = await projectsController.updateProject(
      projectId,
      {
        name: "Updated",
        owner: testUser2._id, // Should be ignored
        members: [], // Should be ignored
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    // Owner must remain unchanged
    expect(result.data.owner._id.toString()).toBe(testUser1._id.toString());
    // Members must remain unchanged
    expect(result.data.members).toHaveLength(0);
  });
});

/**
 * ======================================================================
 * projectsController.removeProject - Integration Tests
 * ======================================================================
 */
describe("projectsController.removeProject - Integration Tests", () => {
  it("should remove a project", async () => {
    const createResult = await projectsController.addProject(
      {
        name: "To Delete",
        description: "Will be deleted",
      },
      testUser1._id,
    );

    const deleteResult = await projectsController.removeProject(
      createResult.data._id,
      testUser1._id,
    );

    expect(deleteResult.success).toBe(true);
    expect(deleteResult.message).toBe("Project deleted successfully");

    // Verify that the project no longer exists
    const checkResult = await projectsController.getProjectById(
      createResult.data._id,
    );
    expect(checkResult.success).toBe(false);
  });
});

/**
 * ======================================================================
 * projectsController - Members management Integration Tests
 * ======================================================================
 */
describe("projectsController - Members management", () => {
  let projectId;

  beforeEach(async () => {
    const result = await projectsController.addProject(
      {
        name: "Team Project",
        description: "Multi-user project",
      },
      testUser1._id,
    );
    projectId = result.data._id;
  });

  describe("addMember", () => {
    it("should prevent adding an existing member twice", async () => {
      await projectsController.addMember(
        projectId,
        testUser2._id,
        testUser1._id,
      );

      const result = await projectsController.addMember(
        projectId,
        testUser2._id,
        testUser1._id,
      );

      expect(result.success).toBe(false);
      expect(result.message).toMatch(/already a member/i);
    });
  });

  describe("removeMember", () => {
    beforeEach(async () => {
      await projectsController.addMember(
        projectId,
        testUser2._id,
        testUser1._id,
      );
    });

    it("should remove a member from the project", async () => {
      const result = await projectsController.removeMember(
        projectId,
        testUser2._id,
        testUser1._id,
      );

      expect(result.success).toBe(true);
      expect(result.data.members).toHaveLength(0);
    });

    it("should prevent removing the project owner", async () => {
      const result = await projectsController.removeMember(
        projectId,
        testUser1._id,
        testUser1._id,
      );

      expect(result.success).toBe(false);
      expect(result.message).toMatch(/Cannot remove the project owner/i);
    });
  });
});
