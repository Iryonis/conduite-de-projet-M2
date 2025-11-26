// tests/integration/tasksController.integration.test.js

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

beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
  await Issue.syncIndexes?.();
  await Task.syncIndexes?.();
});

afterAll(async () => {
  await closeTestDB();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
  await Issue.deleteMany({});
  await Task.deleteMany({});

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

  // Créer un projet test
  const projectResult = await projectsController.addProject(
    {
      name: "Test Project",
      description: "For testing tasks",
    },
    testUser1._id,
  );
  testProject = projectResult.data;

  // Créer une issue test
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

describe("tasksController.createTask - Tests d'intégration", () => {
  it("devrait créer une tâche avec tous les champs", async () => {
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

    // Vérifier dans la BD
    const taskInDb = await Task.findById(result.data._id);
    expect(taskInDb).toBeTruthy();
    expect(taskInDb.title).toBe("Implement feature");
  });

  it("devrait créer une tâche avec les champs minimaux", async () => {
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

  it("devrait échouer si l'issue n'existe pas", async () => {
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

  it("devrait échouer si l'utilisateur n'est pas membre du projet", async () => {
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

describe("tasksController.updateTask - Tests d'intégration", () => {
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

  it("devrait mettre à jour le titre de la tâche", async () => {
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

  it("devrait mettre à jour plusieurs champs", async () => {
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

  it("devrait mettre à jour la date d'échéance", async () => {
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

  it("devrait échouer si la tâche n'existe pas", async () => {
    const result = await tasksController.updateTask(
      "507f1f77bcf86cd799439011",
      { title: "Updated" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });

  it("devrait échouer si l'utilisateur n'est pas membre du projet", async () => {
    const result = await tasksController.updateTask(
      taskId,
      { title: "Unauthorized update" },
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

describe("tasksController.deleteTask - Tests d'intégration", () => {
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

  it("devrait supprimer une tâche", async () => {
    const result = await tasksController.deleteTask(taskId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.message).toBe("Task deleted successfully");

    // Vérifier que la tâche n'existe plus
    const taskInDb = await Task.findById(taskId);
    expect(taskInDb).toBeNull();
  });

  it("devrait échouer si la tâche n'existe pas", async () => {
    const result = await tasksController.deleteTask(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });

  it("devrait échouer si l'utilisateur n'est pas membre du projet", async () => {
    const result = await tasksController.deleteTask(taskId, testUser2._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

describe("tasksController.getIssueTasks - Tests d'intégration", () => {
  beforeEach(async () => {
    // Créer plusieurs tâches (toutes commencent avec le statut par défaut "todo")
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

    // Mettre à jour les statuts via updateTask (car createTask force "todo")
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

  it("devrait retourner toutes les tâches d'une issue", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
    expect(result.total).toBe(3);
  });

  it("devrait filtrer par statut", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
      { status: "todo" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].title).toBe("Task 1");
  });

  it("devrait filtrer par priorité", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
      { priority: "high" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].priority).toBe("high");
  });

  it("devrait trier par titre", async () => {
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

  it("devrait trier par priorité", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser1._id,
      { sortBy: "priority", order: "desc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].priority).toBe("medium");
  });

  it("devrait échouer si l'issue n'existe pas", async () => {
    const result = await tasksController.getIssueTasks(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });

  it("devrait échouer si l'utilisateur n'est pas membre du projet", async () => {
    const result = await tasksController.getIssueTasks(
      testIssue._id,
      testUser2._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

describe("tasksController.getTaskById - Tests d'intégration", () => {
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

  it("devrait retourner une tâche avec tous les détails", async () => {
    const result = await tasksController.getTaskById(taskId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Detailed Task");
    expect(result.data.issue.title).toBe("Test Issue");
    expect(result.data.project.name).toBe("Test Project");
    expect(result.data.createdBy.email).toBe("user1@example.com");
  });

  it("devrait échouer si la tâche n'existe pas", async () => {
    const result = await tasksController.getTaskById(
      "507f1f77bcf86cd799439011",
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });

  it("devrait échouer si l'utilisateur n'est pas membre du projet", async () => {
    const result = await tasksController.getTaskById(taskId, testUser2._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

describe("Scénarios complexes avec tasks", () => {
  it("devrait permettre de créer plusieurs tâches pour une issue", async () => {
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

  it("devrait permettre le workflow complet d'une tâche", async () => {
    // Créer la tâche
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

    // Passer en in_progress
    const progressResult = await tasksController.updateTask(
      taskId,
      { status: "in_progress" },
      testUser1._id,
    );
    expect(progressResult.data.status).toBe("in_progress");

    // Terminer la tâche
    const doneResult = await tasksController.updateTask(
      taskId,
      { status: "done" },
      testUser1._id,
    );
    expect(doneResult.data.status).toBe("done");
  });

  it("devrait permettre d'assigner et réassigner une tâche", async () => {
    // Ajouter user2 au projet
    await projectsController.addMember(
      testProject._id,
      testUser2._id,
      testUser1._id,
    );

    // Créer une tâche non assignée
    const createResult = await tasksController.createTask(
      {
        issueId: testIssue._id,
        title: "Assignable task",
        description: "Can be assigned",
      },
      testUser1._id,
    );
    const taskId = createResult.data._id;

    // Assigner à user1
    const assign1Result = await tasksController.updateTask(
      taskId,
      { assignedTo: testUser1._id },
      testUser1._id,
    );
    expect(assign1Result.data.assignedTo._id.toString()).toBe(
      testUser1._id.toString(),
    );

    // Réassigner à user2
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
