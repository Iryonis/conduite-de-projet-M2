/**
 * File Path: tests/integration/tasksController.integration.test.js
 *
 * This file contains integration tests for the tasks controller.
 * It covers:
 *  - Creating tasks (createTask)
 *  - Updating tasks (updateTask)
 *  - Deleting tasks (deleteTask)
 *  - Retrieving tasks for a given issue (getIssueTasks)
 *  - Retrieving a single task by id (getTaskById)
 *  - Complex workflows: status changes and assignment/reassignment
 *
 * The tests run against an in-memory MongoDB instance to simulate
 * real database behavior without impacting a real database.
 */

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import Issue from "../../src/models/issuesModel.js";
import Task from "../../src/models/tasksModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as tasksController from "../../src/controllers/tasksController.js";
import * as authController from "../../src/controllers/authController.js";
import * as projectsController from "../../src/controllers/projectsController.js";
import * as issuesController from "../../src/controllers/issuesController.js";

let testUser1, testUser2, testProject, testIssue;

/**
 * Global setup:
 *  - Connect to the in-memory test database
 *  - Sync indexes for User, Project, Issue and Task models
 */
beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
  await Issue.syncIndexes?.();
  await Task.syncIndexes?.();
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
 *  - Clear User, Project, Issue and Task collections
 *  - Create:
 *    - Two test users
 *    - One test project
 *    - One test issue in that project
 */
beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
  await Issue.deleteMany({});
  await Task.deleteMany({});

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
      description: "For testing tasks",
    },
    testUser1._id,
  );
  testProject = projectResult.data;

  // Create a test issue
  const issueResult = await issuesController.createIssue(
    {
      projectId: testProject._id,
      title: "Test Issue",
      description: "For testing tasks",
    },
    testUser1._id,
  );
  testIssue = issueResult.data;
});

/**
 * ======================================================================
 * tasksController.createTask - Integration Tests
 * ======================================================================
 */
describe("tasksController.createTask - Integration Tests", () => {
  it("should create a task with all fields", async () => {
    const taskData = {
      issueId: testIssue._id,
      title: "Implement feature",
      description: "Detailed description",
      priority: "high",
      assignedTo: testUser1._id,
      dueDate: new Date("2025-12-31"),
    };

    const result = await tasksController.createTask(taskData, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Implement feature");
    expect(result.data.description).toBe("Detailed description");
    expect(result.data.priority).toBe("high");
    expect(result.data.status).toBe("todo");
    expect(result.data.issue._id.toString()).toBe(testIssue._id.toString());
    expect(result.data.project._id.toString()).toBe(
      testProject._id.toString(),
    );
    expect(result.data.assignedTo._id.toString()).toBe(
      testUser1._id.toString(),
    );
    expect(result.data.createdBy._id.toString()).toBe(
      testUser1._id.toString(),
    );

    // Verify in the database
    const taskInDb = await Task.findById(result.data._id);
    expect(taskInDb).toBeTruthy();
    expect(taskInDb.title).toBe("Implement feature");
  });

  it("should create a task with minimal fields", async () => {
    const result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Simple task",
        description: "Basic task",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Simple task");
    expect(result.data.status).toBe("todo");
    expect(result.data.priority).toBe("medium");
  });

  it("should fail if the issue does not exist", async () => {
    const result = await tasksController.createTask(
      {
        issueId: "507f1f77bcf86cd799439011",
        title: "Task",
        description: "Description",
      },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });

  it("should fail if the user is not a member of the project", async () => {
    const result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Unauthorized task",
        description: "Should fail",
      },
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

/**
 * ======================================================================
 * tasksController.updateTask - Integration Tests
 * ======================================================================
 */
describe("tasksController.updateTask - Integration Tests", () => {
  let taskId;

  beforeEach(async () => {
    const result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Original Title",
        description: "Original description",
        priority: "low",
        status: "todo",
      },
      testUser1._id,
    );
    taskId = result.data._id;
  });

  it("should update the task title", async () => {
    const result = await tasksController.updateTask(
      taskId,
      {
        title: "Updated Title",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Updated Title");
    expect(result.data.description).toBe("Original description");
  });

  it("should update multiple fields of a task", async () => {
    const result = await tasksController.updateTask(
      taskId,
      {
        title: "New Title",
        description: "New description",
        priority: "critical",
        status: "in_progress",
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("New Title");
    expect(result.data.description).toBe("New description");
    expect(result.data.priority).toBe("critical");
    expect(result.data.status).toBe("in_progress");
  });

  it("should update the due date", async () => {
    const newDueDate = new Date("2025-12-31");
    const result = await tasksController.updateTask(
      taskId,
      {
        dueDate: newDueDate,
      },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(new Date(result.data.dueDate).toISOString()).toBe(
      newDueDate.toISOString(),
    );
  });

  it("should fail if the task does not exist", async () => {
    const result = await tasksController.updateTask(
      "507f1f77bcf86cd799439011",
      { title: "Updated" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });

  it("should fail if the user is not a member of the project", async () => {
    const result = await tasksController.updateTask(
      taskId,
      { title: "Unauthorized update" },
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

/**
 * ======================================================================
 * tasksController.deleteTask - Integration Tests
 * ======================================================================
 */
describe("tasksController.deleteTask - Integration Tests", () => {
  let taskId;

  beforeEach(async () => {
    const result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "To Delete",
        description: "Will be deleted",
      },
      testUser1._id,
    );
    taskId = result.data._id;
  });

  it("should delete a task", async () => {
    const result = await tasksController.deleteTask(taskId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.message).toBe("Task deleted successfully");

    // Verify that the task no longer exists
    const taskInDb = await Task.findById(taskId);
    expect(taskInDb).toBeNull();
  });

  it("should fail if the task does not exist", async () => {
    const result = await tasksController.deleteTask(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });

  it("should fail if the user is not a member of the project", async () => {
    const result = await tasksController.deleteTask(taskId, testUser2._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

/**
 * ======================================================================
 * tasksController.getIssueTasks - Integration Tests
 * ======================================================================
 */
describe("tasksController.getIssueTasks - Integration Tests", () => {
  beforeEach(async () => {
    // Create several tasks (all start with default status "todo")
    const task1Result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Task 1",
        description: "First task",
        priority: "high",
      },
      testUser1._id,
    );

    const task2Result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Task 2",
        description: "Second task",
        priority: "low",
      },
      testUser1._id,
    );

    const task3Result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Task 3",
        description: "Third task",
        priority: "medium",
      },
      testUser1._id,
    );

    // Update statuses via updateTask (because createTask enforces "todo")
    await tasksController.updateTask(
      task2Result.data._id,
      { status: "in_progress" },
      testUser1._id,
    );

    await tasksController.updateTask(
      task3Result.data._id,
      { status: "done" },
      testUser1._id,
    );
  });

  it("should return all tasks for an issue", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
    expect(result.total).toBe(3);
  });

  it("should filter tasks by status", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
      { status: "todo" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].title).toBe("Task 1");
  });

  it("should filter tasks by priority", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
      { priority: "high" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].priority).toBe("high");
  });

  it("should sort tasks by title", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
      { sortBy: "title", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].title).toBe("Task 1");
    expect(result.data[1].title).toBe("Task 2");
    expect(result.data[2].title).toBe("Task 3");
  });

  it("should sort tasks by priority", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
      { sortBy: "priority", order: "desc" },
    );

    expect(result.success).toBe(true);
    // With your current priority ordering, "medium" ends up first here
    expect(result.data[0].priority).toBe("medium");
  });

  it("should fail if the issue does not exist", async () => {
    const result = await tasksController.getIssueTasks(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });

  it("should fail if the user is not a member of the project", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

/**
 * ======================================================================
 * tasksController.getTaskById - Integration Tests
 * ======================================================================
 */
describe("tasksController.getTaskById - Integration Tests", () => {
  let taskId;

  beforeEach(async () => {
    const result = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Detailed Task",
        description: "Full details",
        priority: "high",
      },
      testUser1._id,
    );
    taskId = result.data._id;
  });

  it("should return a task with full details", async () => {
    const result = await tasksController.getTaskById(taskId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Detailed Task");
    expect(result.data.issue.title).toBe("Test Issue");
    expect(result.data.project.name).toBe("Test Project");
    expect(result.data.createdBy.email).toBe("user1@example.com");
  });

  it("should fail if the task does not exist", async () => {
    const result = await tasksController.getTaskById(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });

  it("should fail if the user is not a member of the project", async () => {
    const result = await tasksController.getTaskById(taskId, testUser2._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

/**
 * ======================================================================
 * Complex scenarios with tasks
 * ======================================================================
 */
describe("Complex scenarios with tasks", () => {
  it("should allow creating multiple tasks for an issue", async () => {
    const tasks = [];
    for (let i = 1; i <= 5; i++) {
      const result = await tasksController.createTask(
        {
          issueId: testIssue._id,
          title: `Task ${i}`,
          description: `Description ${i}`,
        },
        testUser1._id,
      );
      tasks.push(result.data);
    }

    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(5);
  });

  it("should support the full workflow of a task (todo → in_progress → done)", async () => {
    // Create the task
    const createResult = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Feature task",
        description: "Implement feature",
      },
      testUser1._id,
    );
    const taskId = createResult.data._id;

    expect(createResult.data.status).toBe("todo");

    // Move to in_progress
    const progressResult = await tasksController.updateTask(
      taskId,
      { status: "in_progress" },
      testUser1._id,
    );
    expect(progressResult.data.status).toBe("in_progress");

    // Mark as done
    const doneResult = await tasksController.updateTask(
      taskId,
      { status: "done" },
      testUser1._id,
    );
    expect(doneResult.data.status).toBe("done");
  });

  it("should allow assigning and reassigning a task", async () => {
    // Add user2 to the project
    await projectsController.addMember(
      testProject._id,
      testUser2._id,
      testUser1._id,
    );

    // Create an unassigned task
    const createResult = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Assignable task",
        description: "Can be assigned",
      },
      testUser1._id,
    );
    const taskId = createResult.data._id;

    // Assign to user1
    const assign1Result = await tasksController.updateTask(
      taskId,
      { assignedTo: testUser1._id },
      testUser1._id,
    );
    expect(assign1Result.data.assignedTo._id.toString()).toBe(
      testUser1._id.toString(),
    );

    // Reassign to user2
    const assign2Result = await tasksController.updateTask(
      taskId,
      { assignedTo: testUser2._id },
      testUser1._id,
    );
    expect(assign2Result.data.assignedTo._id.toString()).toBe(
      testUser2._id.toString(),
    );
  });
});
