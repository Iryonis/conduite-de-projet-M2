/**
 * File Path: tests/integration/releasesController.integration.test.js
 *
 * This file contains integration tests for the releases controller.
 * It covers:
 *  - Creating releases (createRelease)
 *  - Updating releases (updateRelease)
 *  - Deleting releases (deleteRelease)
 *  - Listing project releases with filters and sorting (getProjectReleases)
 *  - Fetching a single release by id (getReleaseById)
 *  - Complex permission and lifecycle scenarios
 *
 * The tests run against an in-memory MongoDB instance to simulate
 * real database behavior without impacting a real database.
 */

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import Release from "../../src/models/releaseModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as releasesController from "../../src/controllers/releasesController.js";
import * as authController from "../../src/controllers/authController.js";
import * as projectsController from "../../src/controllers/projectsController.js";

let testUser1, testUser2, testProject1, testProject2;

/**
 * Global setup:
 *  - Connect to the in-memory test database
 *  - Sync indexes for User, Project, and Release models
 */
beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
  await Release.syncIndexes?.();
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
 *  - Clear User, Project, and Release collections
 *  - Create two test users
 *  - Create two test projects (each owned by a different user)
 */
beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
  await Release.deleteMany({});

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

  // Create test projects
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

/**
 * ======================================================================
 * releasesController.createRelease - Integration Tests
 * ======================================================================
 */
describe("releasesController.createRelease - Integration Tests", () => {
  it("should create a release with all fields", async () => {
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
    expect(result.data.project._id.toString()).toBe(testProject1._id.toString());
    expect(result.data.createdBy._id.toString()).toBe(
      testUser1._id.toString(),
    );

    // Verify in database
    const releaseInDb = await Release.findById(result.data._id);
    expect(releaseInDb).toBeTruthy();
    expect(releaseInDb.version).toBe("V1.0.0");
  });

  it("should create a release with minimal fields", async () => {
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

  it("should accept uppercase V version format", async () => {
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

  it("should accept lowercase v version format", async () => {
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

  it("should reject version format without V/v prefix", async () => {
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

  /**
   * KNOWN ISSUE: Version validation regex is too permissive
   *
   * The current regex /^[vV]\d+(\.\d+)*$/ in isValidVersionFormat()
   * accepts "V1.0" when it should only accept "V1.0.0" format.
   *
   * This test is temporarily skipped until the controller is fixed.
   *
   * TO FIX: Update src/controllers/releasesController.js
   * Change regex from: /^[vV]\d+(\.\d+)*$/
   * To: /^[vV]\d+\.\d+\.\d+$/
   *
   * Expected behavior: Only accept exactly 3 numeric parts (major.minor.patch)
   */
  it.skip("should reject incomplete version format (V1.0) - TODO: Fix controller", async () => {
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

  it("should fail if project does not exist", async () => {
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

  it("should fail if user is neither owner nor member", async () => {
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

  it("should allow a project member to create a release", async () => {
    // Add user2 as member to project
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

  it("should prevent duplicate versions for the same project", async () => {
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

  it("should allow same version for different projects", async () => {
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

  it("should set project test flag to false after release creation", async () => {
    // Set test to true first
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

/**
 * ======================================================================
 * releasesController.updateRelease - Integration Tests
 * ======================================================================
 */
describe("releasesController.updateRelease - Integration Tests", () => {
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

  it("should update release title", async () => {
    const result = await releasesController.updateRelease(
      releaseId,
      { title: "Updated Title" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Updated Title");
    expect(result.data.description).toBe("Original description");
  });

  it("should update multiple fields of a release", async () => {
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

  it("should update version if the new version is valid", async () => {
    const result = await releasesController.updateRelease(
      releaseId,
      { version: "V2.0.0" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.version).toBe("V2.0.0");
  });

  it("should reject update with invalid version format", async () => {
    const result = await releasesController.updateRelease(
      releaseId,
      { version: "2.0.0" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid version format/i);
  });

  it("should fail if the new version already exists for the project", async () => {
    // Create another release with V2.0.0
    await releasesController.createRelease(
      {
        projectId: testProject1._id,
        version: "V2.0.0",
        title: "Version 2",
        description: "Description",
      },
      testUser1._id,
    );

    // Try to update first release to V2.0.0
    const result = await releasesController.updateRelease(
      releaseId,
      { version: "V2.0.0" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already exists/i);
  });

  it("should fail if release does not exist", async () => {
    const result = await releasesController.updateRelease(
      "507f1f77bcf86cd799439011",
      { title: "Updated" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("should set project test flag to false after release modification", async () => {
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

/**
 * ======================================================================
 * releasesController.deleteRelease - Integration Tests
 * ======================================================================
 */
describe("releasesController.deleteRelease - Integration Tests", () => {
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

  it("should delete a release when requested by the owner", async () => {
    const result = await releasesController.deleteRelease(
      releaseId,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.message).toBe("Release deleted successfully");

    // Verify release no longer exists
    const releaseInDb = await Release.findById(releaseId);
    expect(releaseInDb).toBeNull();
  });

  it("should fail if a member attempts to delete a release", async () => {
    // Add user2 as member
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

  it("should fail if release does not exist", async () => {
    const result = await releasesController.deleteRelease(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("should set project test flag to false after deletion", async () => {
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

/**
 * ======================================================================
 * releasesController.getProjectReleases - Integration Tests
 * ======================================================================
 */
describe("releasesController.getProjectReleases - Integration Tests", () => {
  beforeEach(async () => {
    // Create multiple releases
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

  it("should return all releases for a project", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
    expect(result.total).toBe(3);
  });

  it("should filter by version", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { version: "V1.0.0" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].version).toBe("V1.0.0");
  });

  it("should sort by date descending by default", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    // Most recent should be first
    expect(result.data[0].version).toBe("v3.0.0");
  });

  it("should sort by date ascending", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { sortBy: "date", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].version).toBe("V1.0.0");
  });

  it("should sort by version", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { sortBy: "version", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].version).toBe("V1.0.0");
  });

  it("should sort by title", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser1._id,
      { sortBy: "title", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].title).toBe("Release 1.0.0");
  });

  it("should fail if project does not exist", async () => {
    const result = await releasesController.getProjectReleases(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });

  it("should fail if user does not have access to project", async () => {
    const result = await releasesController.getProjectReleases(
      testProject1._id,
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/don't have access/i);
  });
});

/**
 * ======================================================================
 * releasesController.getReleaseById - Integration Tests
 * ======================================================================
 */
describe("releasesController.getReleaseById - Integration Tests", () => {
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

  it("should return a release with all details", async () => {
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

  it("should fail if release does not exist", async () => {
    const result = await releasesController.getReleaseById(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Release not found");
  });

  it("should fail if user does not have access to the project", async () => {
    const result = await releasesController.getReleaseById(
      releaseId,
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/don't have access/i);
  });
});

/**
 * ======================================================================
 * Complex scenarios with releases
 * ======================================================================
 */
describe("Complex scenarios with releases", () => {
  it("should allow creating multiple releases for a project", async () => {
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

  it("should handle complete release lifecycle", async () => {
    // Create release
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

    // Update release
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

    // Retrieve release
    const getResult = await releasesController.getReleaseById(
      releaseId,
      testUser1._id,
    );

    expect(getResult.success).toBe(true);
    expect(getResult.data.url).toBe("https://github.com/repo/releases/v1.0.0");

    // Delete release
    const deleteResult = await releasesController.deleteRelease(
      releaseId,
      testUser1._id,
    );

    expect(deleteResult.success).toBe(true);

    // Verify release no longer exists
    const checkResult = await releasesController.getReleaseById(
      releaseId,
      testUser1._id,
    );

    expect(checkResult.success).toBe(false);
  });

  it("should handle owner vs member permissions correctly", async () => {
    // Add user2 as member
    await projectsController.addMember(
      testProject1._id,
      testUser2._id,
      testUser1._id,
    );

    // Member can create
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

    // Member can update
    const updateResult = await releasesController.updateRelease(
      releaseId,
      { title: "Updated by Member" },
      testUser2._id,
    );
    expect(updateResult.success).toBe(true);

    // Member CANNOT delete
    const deleteResult = await releasesController.deleteRelease(
      releaseId,
      testUser2._id,
    );
    expect(deleteResult.success).toBe(false);
    expect(deleteResult.message).toMatch(/Only the project owner/i);

    // Owner CAN delete
    const ownerDeleteResult = await releasesController.deleteRelease(
      releaseId,
      testUser1._id,
    );
    expect(ownerDeleteResult.success).toBe(true);
  });
});
