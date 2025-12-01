/**
 * File Path: tests/integration/models.test.js
 *
 * This file contains integration tests for:
 *  - User model (userModel)
 *  - Project model (projectsModel)
 *
 * It validates:
 *  - Required fields and validation rules
 *  - Password hashing behavior on create and update
 *  - Default values and enum constraints
 *  - Project statistics initialization and timestamps
 *  - Members and tags structure
 *  - updatedAt timestamp behavior on save
 */

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";

/**
 * Global setup:
 *  - Connect to in-memory test database
 *  - Sync indexes for User and Project models
 */
beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
});

/**
 * Global teardown:
 *  - Close in-memory test database
 */
afterAll(async () => {
  await closeTestDB();
});

/**
 * Before each test:
 *  - Clear User and Project collections to ensure isolation
 */
beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
});

describe("User Model", () => {
  describe("User creation", () => {
    it("should create a user with all required fields", async () => {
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

    it("should generate a unique ID for each user", async () => {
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

    it("should hash the password before saving", async () => {
      const user = await User.create({
        name: "Test User",
        email: "test@example.com",
        password: "plainPassword",
      });

      expect(user.password).not.toBe("plainPassword");
      expect(user.password).toMatch(/^\$2[aby]\$/); // bcrypt format
    });

    it("should fail without a name", async () => {
      try {
        await User.create({
          email: "test@example.com",
          password: "password123",
        });
        expect.fail("Should have failed");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `name` is required/);
      }
    });

    it("should fail without an email", async () => {
      try {
        await User.create({
          name: "Test User",
          password: "password123",
        });
        expect.fail("Should have failed");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `email` is required/);
      }
    });

    it("should fail without a password", async () => {
      try {
        await User.create({
          name: "Test User",
          email: "test@example.com",
        });
        expect.fail("Should have failed");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `password` is required/);
      }
    });

    it("should prevent duplicate emails", async () => {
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
        expect.fail("Should have failed");
      } catch (error) {
        // MongoDB error code for duplicate key
        expect(error.code).toBe(11000);
      }
    });
  });

  describe("User update", () => {
    it("should hash the new password on update", async () => {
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

    it("should not re-hash the password if it is not modified", async () => {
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

  /**
   * Create a fresh owner user before each Project Model test.
   */
  beforeEach(async () => {
    testUser = await User.create({
      name: "Project Owner",
      email: "owner@example.com",
      password: "pass123",
    });
  });

  describe("Project creation", () => {
    it("should create a project with all required fields", async () => {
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

    it("should apply default values", async () => {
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

    it("should initialize statistics to zero", async () => {
      const project = await Project.create({
        name: "Stats Project",
        owner: testUser._id,
      });

      expect(project.stats.tasksCount).toBe(0);
      expect(project.stats.closedTasksCount).toBe(0);
      expect(project.stats.issuesCount).toBe(0);
      expect(project.stats.closedIssuesCount).toBe(0);
    });

    it("should automatically create timestamps", async () => {
      const project = await Project.create({
        name: "Timestamped Project",
        owner: testUser._id,
      });

      expect(project.createdAt).toBeDefined();
      expect(project.updatedAt).toBeDefined();
      expect(project.createdAt).toBeInstanceOf(Date);
      expect(project.updatedAt).toBeInstanceOf(Date);
    });

    it("should generate a unique ID for each project", async () => {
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

    it("should accept all valid statuses", async () => {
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

    it("should reject an invalid status", async () => {
      try {
        await Project.create({
          name: "Invalid Status Project",
          owner: testUser._id,
          status: "invalid-status",
        });
        expect.fail("Should have failed");
      } catch (error) {
        expect(error.message).toMatch(/is not a valid enum value/);
      }
    });

    it("should fail without a name", async () => {
      try {
        await Project.create({
          owner: testUser._id,
        });
        expect.fail("Should have failed");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `name` is required/);
      }
    });

    it("should fail without an owner", async () => {
      try {
        await Project.create({
          name: "No Owner",
        });
        expect.fail("Should have failed");
      } catch (error) {
        expect(error.message).toMatch(/required|Path `owner` is required/);
      }
    });
  });

  describe("Members management", () => {
    it("should add members to a project", async () => {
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
    it("should accept multiple tags", async () => {
      const project = await Project.create({
        name: "Tagged Project",
        owner: testUser._id,
        tags: ["javascript", "react", "node"],
      });

      expect(project.tags).toEqual(["javascript", "react", "node"]);
    });
  });

  describe("Project update", () => {
    it("should update the updatedAt timestamp on save", async () => {
      const project = await Project.create({
        name: "Original Name",
        owner: testUser._id,
      });

      const originalUpdatedAt = project.updatedAt;

      // Wait a bit to ensure the timestamp changes
      await new Promise((resolve) => setTimeout(resolve, 10));

      project.name = "Updated Name";
      await project.save();

      expect(project.updatedAt.getTime()).toBeGreaterThan(
        originalUpdatedAt.getTime(),
      );
    });
  });
});
