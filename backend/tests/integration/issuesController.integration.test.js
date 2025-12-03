/**
 * File Path: tests/integration/issuesController.integration.test.js
 *
 * This file contains integration tests for the issues controller.
 * It covers:
 *  - Creating issues (createIssue)
 *  - Updating issues (updateIssue)
 *  - Deleting issues (deleteIssue)
 *  - Closing and reopening issues (closeIssue, reopenIssue)
 *  - Assigning issues (assignIssue)
 *  - Fetching project issues with filters and sorting (getProjectIssues)
 *  - Complex workflows and project statistics integrity
 *
 * The tests run against an in-memory MongoDB instance to ensure realistic
 * behavior without impacting a real database.
 */

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import Issue from "../../src/models/issuesModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as issuesController from "../../src/controllers/issuesController.js";
import * as authController from "../../src/controllers/authController.js";
import * as projectsController from "../../src/controllers/projectsController.js";

let testUser1, testUser2, testProject;

/**
 * Global setup:
 *  - Connect to the in-memory database
 *  - Sync indexes for User, Project, and Issue models
 */
beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
  await Issue.syncIndexes?.();
});

/**
 * Global teardown:
 *  - Close the in-memory database connection and server
 */
afterAll(async () => {
  await closeTestDB();
});

/**
 * Before each test:
 *  - Clear User, Project, and Issue collections
 *  - Create two test users
 *  - Create a test project owned by testUser1
 */
beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
  await Issue.deleteMany({});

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

  // Create a test project
  const projectResult = await projectsController.addProject(
    {
      name: "Test Project",
      description: "For testing issues",
    },
    testUser1._id,
  );
  testProject = projectResult.data;
});

/**
 * ======================================================================
 * issuesController.createIssue - Integration Tests
 * ======================================================================
 */
describe("issuesController.createIssue - Integration Tests", () => {
  it("should create an issue with all fields", async () => {
    const issueData = {
      projectId: testProject._id,
      title: "Critical Bug",
      description: "Detailed description of the bug",
      priority: "critical",
      labels: ["bug", "urgent"],
      assignedTo: testUser1._id,
    };

    const result = await issuesController.createIssue(issueData, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Critical Bug");
    expect(result.data.description).toBe("Detailed description of the bug");
    expect(result.data.priority).toBe("critical");
    expect(result.data.labels).toEqual(["bug", "urgent"]);
    expect(result.data.status).toBe("todo");
    expect(result.data.issueNumber).toBe(1);
    expect(result.data.project._id.toString()).toBe(testProject._id.toString());
    expect(result.data.assignedTo._id.toString()).toBe(testUser1._id.toString());
    expect(result.data.createdBy._id.toString()).toBe(testUser1._id.toString());

    // Verify in database
    const issueInDb = await Issue.findById(result.data._id);
    expect(issueInDb).toBeTruthy();
    expect(issueInDb.title).toBe("Critical Bug");
  });

  it("should create an issue with minimal required fields", async () => {
    const result = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Simple issue",
        description: "Basic issue",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Simple issue");
    expect(result.data.status).toBe("todo");
    expect(result.data.priority).toBe("medium");
    expect(result.data.issueNumber).toBe(1);
  });

  it("should generate incremental issueNumbers", async () => {
    const issue1 = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 1",
        description: "First issue",
      },
      testUser1._id,
    );

    const issue2 = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 2",
        description: "Second issue",
      },
      testUser1._id,
    );

    const issue3 = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 3",
        description: "Third issue",
      },
      testUser1._id,
    );

    expect(issue1.data.issueNumber).toBe(1);
    expect(issue2.data.issueNumber).toBe(2);
    expect(issue3.data.issueNumber).toBe(3);
  });

  it("should update project statistics when creating issues", async () => {
    await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 1",
        description: "Description",
      },
      testUser1._id,
    );

    await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 2",
        description: "Description",
      },
      testUser1._id,
    );

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.issuesCount).toBe(2);
    expect(updatedProject.issues).toHaveLength(2);
  });

  it("should fail if project does not exist", async () => {
    const result = await issuesController.createIssue(
      {
        projectId: "507f1f77bcf86cd799439011",
        title: "Issue",
        description: "Description",
      },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
  });

  it("should fail if user is not a member of the project", async () => {
    const result = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Unauthorized issue",
        description: "Should fail",
      },
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });

  it("should set test flag to false after issue creation", async () => {
    // First set test=true on the project
    await projectsController.updateTestStatus(testProject._id, true, testUser1._id);

    await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue",
        description: "Description",
      },
      testUser1._id,
    );

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.test).toBe(false);
  });
});

/**
 * ======================================================================
 * issuesController.updateIssue - Integration Tests
 * ======================================================================
 */
describe("issuesController.updateIssue - Integration Tests", () => {
  let issueId;

  beforeEach(async () => {
    const result = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Original Title",
        description: "Original description",
        priority: "low",
        status: "todo",
      },
      testUser1._id,
    );
    issueId = result.data._id;
  });

  it("should update the issue title", async () => {
    const result = await issuesController.updateIssue(
      issueId,
      { title: "Updated Title" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Updated Title");
    expect(result.data.description).toBe("Original description");
  });

  it("should update multiple fields on the issue", async () => {
    const result = await issuesController.updateIssue(
      issueId,
      {
        title: "New Title",
        description: "New description",
        priority: "critical",
        status: "in_progress",
        labels: ["updated", "tags"],
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("New Title");
    expect(result.data.description).toBe("New description");
    expect(result.data.priority).toBe("critical");
    expect(result.data.status).toBe("in_progress");
    expect(result.data.labels).toEqual(["updated", "tags"]);
  });

  it("should increment closedIssuesCount when status changes to done", async () => {
    const result = await issuesController.updateIssue(
      issueId,
      { status: "done" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("done");

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.closedIssuesCount).toBe(1);
  });

  it("should decrement closedIssuesCount when status changes from done to another status", async () => {
    // First close the issue
    await issuesController.updateIssue(
      issueId,
      { status: "done" },
      testUser1._id,
    );

    // Then reopen the issue
    const result = await issuesController.updateIssue(
      issueId,
      { status: "todo" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("todo");

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.closedIssuesCount).toBe(0);
  });

  it("should fail if the issue does not exist", async () => {
    const result = await issuesController.updateIssue(
      "507f1f77bcf86cd799439011",
      { title: "Updated" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });

  it("should set test flag to false after updating an issue", async () => {
    await projectsController.updateTestStatus(testProject._id, true, testUser1._id);

    await issuesController.updateIssue(
      issueId,
      { title: "Updated" },
      testUser1._id,
    );

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.test).toBe(false);
  });
});

/**
 * ======================================================================
 * issuesController.deleteIssue - Integration Tests
 * ======================================================================
 */
describe("issuesController.deleteIssue - Integration Tests", () => {
  let issueId;

  beforeEach(async () => {
    const result = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "To Delete",
        description: "Will be deleted",
      },
      testUser1._id,
    );
    issueId = result.data._id;
  });

  it("should delete an issue", async () => {
    const result = await issuesController.deleteIssue(issueId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.message).toBe("Issue deleted successfully");

    // Verify issue no longer exists
    const issueInDb = await Issue.findById(issueId);
    expect(issueInDb).toBeNull();
  });

  it("should update project statistics after deletion", async () => {
    await issuesController.deleteIssue(issueId, testUser1._id);

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.issuesCount).toBe(0);
    expect(updatedProject.issues).toHaveLength(0);
  });

  it("should decrement closedIssuesCount when a closed issue is deleted", async () => {
    // Close the issue first
    await issuesController.closeIssue(issueId, testUser1._id);

    // Then delete it
    await issuesController.deleteIssue(issueId, testUser1._id);

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.issuesCount).toBe(0);
    expect(updatedProject.stats.closedIssuesCount).toBe(0);
  });
});

/**
 * ======================================================================
 * issuesController.closeIssue - Integration Tests
 * ======================================================================
 */
describe("issuesController.closeIssue - Integration Tests", () => {
  let issueId;

  beforeEach(async () => {
    const result = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "To Close",
        description: "Will be closed",
      },
      testUser1._id,
    );
    issueId = result.data._id;
  });

  it("should close an issue", async () => {
    const result = await issuesController.closeIssue(issueId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("done");
    expect(result.data.closedAt).toBeDefined();

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.closedIssuesCount).toBe(1);
  });

  it("should fail if the issue is already closed", async () => {
    await issuesController.closeIssue(issueId, testUser1._id);

    const result = await issuesController.closeIssue(issueId, testUser1._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already done/i);
  });
});

/**
 * ======================================================================
 * issuesController.reopenIssue - Integration Tests
 * ======================================================================
 */
describe("issuesController.reopenIssue - Integration Tests", () => {
  let issueId;

  beforeEach(async () => {
    const result = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "To Reopen",
        description: "Will be reopened",
      },
      testUser1._id,
    );
    issueId = result.data._id;
    await issuesController.closeIssue(issueId, testUser1._id);
  });

  it("should reopen a closed issue", async () => {
    const result = await issuesController.reopenIssue(issueId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("todo");
    expect(result.data.closedAt).toBeNull();

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.closedIssuesCount).toBe(0);
  });

  it("should fail if the issue is already open", async () => {
    await issuesController.reopenIssue(issueId, testUser1._id);

    const result = await issuesController.reopenIssue(issueId, testUser1._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already open/i);
  });
});

/**
 * ======================================================================
 * issuesController.assignIssue - Integration Tests
 * ======================================================================
 */
describe("issuesController.assignIssue - Integration Tests", () => {
  let issueId;

  beforeEach(async () => {
    const result = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "To Assign",
        description: "Will be assigned",
      },
      testUser1._id,
    );
    issueId = result.data._id;

    // Add user2 as a project member
    await projectsController.addMember(
      testProject._id,
      testUser2._id,
      testUser1._id,
    );
  });

  it("should assign an issue to a user", async () => {
    const result = await issuesController.assignIssue(
      issueId,
      testUser2._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.assignedTo._id.toString()).toBe(testUser2._id.toString());
  });

  it("should allow reassigning an issue to another user", async () => {
    await issuesController.assignIssue(issueId, testUser1._id, testUser1._id);

    const result = await issuesController.assignIssue(
      issueId,
      testUser2._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.assignedTo._id.toString()).toBe(testUser2._id.toString());
  });
});

/**
 * ======================================================================
 * issuesController.getProjectIssues - Integration Tests
 * ======================================================================
 */
describe("issuesController.getProjectIssues - Integration Tests", () => {
  beforeEach(async () => {
    // Create multiple issues with different statuses and priorities
    await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 1",
        description: "First issue",
        priority: "high",
        status: "todo",
        labels: ["bug"],
      },
      testUser1._id,
    );

    const issue2 = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 2",
        description: "Second issue",
        priority: "low",
        status: "todo",
      },
      testUser1._id,
    );

    const issue3 = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Issue 3",
        description: "Third issue",
        priority: "medium",
        status: "todo",
      },
      testUser1._id,
    );

    // Update statuses via updateIssue
    await issuesController.updateIssue(
      issue2.data._id,
      { status: "in_progress" },
      testUser1._id,
    );

    await issuesController.updateIssue(
      issue3.data._id,
      { status: "done" },
      testUser1._id,
    );
  });

  it("should return all issues for a project", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
    expect(result.total).toBe(3);
  });

  it("should filter by status", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { status: "todo" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].status).toBe("todo");
  });

  it("should filter by priority", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { priority: "high" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].priority).toBe("high");
  });

  it("should filter by labels", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { labels: ["bug"] },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].labels).toContain("bug");
  });

  it("should sort by issueNumber", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { sortBy: "issueNumber", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].issueNumber).toBe(1);
    expect(result.data[1].issueNumber).toBe(2);
    expect(result.data[2].issueNumber).toBe(3);
  });

  it("should sort by title", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { sortBy: "title", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].title).toBe("Issue 1");
  });
});

/**
 * ======================================================================
 * Complex scenarios with issues
 * ======================================================================
 */
describe("Complex scenarios with issues", () => {
  it("should handle the full workflow of an issue", async () => {
    // Create the issue
    const createResult = await issuesController.createIssue(
      {
        projectId: testProject._id,
        title: "Feature issue",
        description: "Implement feature",
      },
      testUser1._id,
    );
    const issueId = createResult.data._id;

    expect(createResult.data.status).toBe("todo");
    expect(createResult.data.issueNumber).toBe(1);

    // Move to in_progress
    const progressResult = await issuesController.updateIssue(
      issueId,
      { status: "in_progress" },
      testUser1._id,
    );
    expect(progressResult.data.status).toBe("in_progress");

    // Close the issue
    const closeResult = await issuesController.closeIssue(
      issueId,
      testUser1._id,
    );
    expect(closeResult.data.status).toBe("done");

    // Reopen the issue
    const reopenResult = await issuesController.reopenIssue(
      issueId,
      testUser1._id,
    );
    expect(reopenResult.data.status).toBe("todo");
  });

  it("should maintain project statistics integrity", async () => {
    // Create 5 issues
    const issues = [];
    for (let i = 1; i <= 5; i++) {
      const result = await issuesController.createIssue(
        {
          projectId: testProject._id,
          title: `Issue ${i}`,
          description: `Description ${i}`,
        },
        testUser1._id,
      );
      issues.push(result.data);
    }

    let project = await Project.findById(testProject._id);
    expect(project.stats.issuesCount).toBe(5);

    // Close 3 issues
    await issuesController.closeIssue(issues[0]._id, testUser1._id);
    await issuesController.closeIssue(issues[1]._id, testUser1._id);
    await issuesController.closeIssue(issues[2]._id, testUser1._id);

    project = await Project.findById(testProject._id);
    expect(project.stats.closedIssuesCount).toBe(3);

    // Delete 1 closed issue
    await issuesController.deleteIssue(issues[0]._id, testUser1._id);

    project = await Project.findById(testProject._id);
    expect(project.stats.issuesCount).toBe(4);
    expect(project.stats.closedIssuesCount).toBe(2);
  });
});
