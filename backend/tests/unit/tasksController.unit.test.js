// tests/unit/tasksController.unit.test.js
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../src/models/tasksModel.js", () => {
  return {
    default: {
      create: vi.fn(),
      findById: vi.fn(),
      find: vi.fn(),
      findByIdAndUpdate: vi.fn(),
      findByIdAndDelete: vi.fn(),
      syncIndexes: vi.fn().mockResolvedValue(),
    },
  };
});

vi.mock("../../src/models/issuesModel.js", () => {
  return {
    default: {
      findById: vi.fn(),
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

import Task from "../../src/models/tasksModel.js";
import Issue from "../../src/models/issuesModel.js";
import Project from "../../src/models/projectsModel.js";
import * as tasksController from "../../src/controllers/tasksController.js";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("tasksController.createTask - Tests unitaires", () => {
  it("devrait créer une tâche avec succès", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user123" }],
      stats: { tasksCount: 0 },
      tasks: [],
      test: true,
      save: vi.fn().mockResolvedValue(true),
    };

    const mockIssue = {
      _id: "issue123",
      project: mockProject,
    };

    const mockTask = {
      _id: "task123",
      title: "New Task",
      description: "Task description",
      issue: "issue123",
      project: "project123",
      createdBy: "user123",
      status: "todo",
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    Task.create.mockResolvedValue(mockTask);

    // 4 niveaux de populate pour matcher le controller
    Task.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockResolvedValue(mockTask),
          }),
        }),
      }),
    });

    const result = await tasksController.createTask(
      {
        issueId: "issue123",
        title: "New Task",
        description: "Task description",
      },
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockTask);
    expect(Task.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "New Task",
        description: "Task description",
        issue: "issue123",
        createdBy: "user123",
        status: "todo",
      }),
    );
  });

  it("devrait échouer si l'issue n'existe pas", async () => {
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    });

    const result = await tasksController.createTask(
      {
        issueId: "nonexistent",
        title: "Task",
        description: "Description",
      },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
    expect(Task.create).not.toHaveBeenCalled();
  });

  it("devrait échouer si l'utilisateur n'est pas membre", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    const result = await tasksController.createTask(
      {
        issueId: "issue123",
        title: "Task",
        description: "Description",
      },
      "user456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });

  it("devrait créer une tâche avec tous les champs optionnels", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
      stats: { tasksCount: 0 },
      tasks: [],
      test: true,
      save: vi.fn().mockResolvedValue(true),
    };

    const mockIssue = {
      _id: "issue123",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    Task.create.mockResolvedValue({ _id: "task123" });

    // 4 niveaux de populate ici aussi
    Task.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockResolvedValue({ _id: "task123" }),
          }),
        }),
      }),
    });

    await tasksController.createTask(
      {
        issueId: "issue123",
        title: "Complete Task",
        description: "Full description",
        priority: "critical",
        assignedTo: "user456",
        dueDate: new Date("2025-12-31"),
      },
      "user123",
    );

    expect(Task.create).toHaveBeenCalledWith(
      expect.objectContaining({
        priority: "critical",
        assignedTo: "user456",
        dueDate: expect.any(Date),
      }),
    );
  });
});

describe("tasksController.updateTask - Tests unitaires", () => {
  it("devrait mettre à jour une tâche", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user123" }],
    };

    const mockTask = {
      _id: "task123",
      title: "Original Title",
      status: "todo",
      project: mockProject,
    };

    const mockUpdatedTask = {
      _id: "task123",
      title: "Updated Title",
      status: "todo",
    };

    Task.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockTask),
    });

    // Mock pour Project.findByIdAndUpdate (appelé pour mettre à jour test: false)
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    // 4 niveaux de populate pour findByIdAndUpdate
    Task.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockResolvedValue(mockUpdatedTask),
          }),
        }),
      }),
    });

    const result = await tasksController.updateTask(
      "task123",
      { title: "Updated Title" },
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockUpdatedTask);
  });

  it("devrait filtrer les champs modifiables", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockTask = {
      _id: "task123",
      status: "todo",
      project: mockProject,
    };

    Task.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockTask),
    });

    // Mock pour Project.findByIdAndUpdate
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    Task.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockResolvedValue({}),
          }),
        }),
      }),
    });

    await tasksController.updateTask(
      "task123",
      {
        title: "New Title",
        issue: "newissue",
        project: "newproject",
        createdBy: "newuser",
      },
      "user123",
    );

    expect(Task.findByIdAndUpdate).toHaveBeenCalledWith(
      "task123",
      expect.objectContaining({ title: "New Title" }),
      expect.anything(),
    );

    expect(Task.findByIdAndUpdate).not.toHaveBeenCalledWith(
      "task123",
      expect.objectContaining({ issue: expect.anything() }),
      expect.anything(),
    );
  });

  it("devrait échouer si la tâche n'existe pas", async () => {
    Task.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    });

    const result = await tasksController.updateTask(
      "nonexistent",
      { title: "Updated" },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });
});

describe("tasksController.deleteTask - Tests unitaires", () => {
  it("devrait supprimer une tâche", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockTask = {
      _id: "task123",
      title: "To Delete",
      status: "todo",
      project: mockProject,
    };

    Task.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockTask),
    });

    Task.findByIdAndDelete.mockResolvedValue(mockTask);

    // Mock pour Project.findByIdAndUpdate
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await tasksController.deleteTask("task123", "user123");

    expect(result.success).toBe(true);
    expect(result.message).toBe("Task deleted successfully");
    expect(Task.findByIdAndDelete).toHaveBeenCalledWith("task123");
  });

  it("devrait échouer si la tâche n'existe pas", async () => {
    Task.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    });

    const result = await tasksController.deleteTask("nonexistent", "user123");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
    expect(Task.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it("devrait échouer si l'utilisateur n'est pas membre", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
    };

    const mockTask = {
      _id: "task123",
      project: mockProject,
    };

    Task.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockTask),
    });

    const result = await tasksController.deleteTask("task123", "user456");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

describe("tasksController.getIssueTasks - Tests unitaires", () => {
  it("devrait retourner les tâches d'une issue", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      project: mockProject,
    };

    const mockTasks = [
      { _id: "task1", title: "Task 1" },
      { _id: "task2", title: "Task 2" },
    ];

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    Task.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue(mockTasks),
        }),
      }),
    });

    const result = await tasksController.getIssueTasks("issue123", "user123");

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockTasks);
    expect(result.total).toBe(2);
  });

  it("devrait appliquer les filtres de statut", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    Task.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue([]),
        }),
      }),
    });

    await tasksController.getIssueTasks("issue123", "user123", {
      status: "in_progress",
    });

    expect(Task.find).toHaveBeenCalledWith(
      expect.objectContaining({ status: "in_progress" }),
    );
  });

  it("devrait appliquer le tri", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    const sortMock = vi.fn().mockResolvedValue([]);
    Task.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: sortMock,
        }),
      }),
    });

    await tasksController.getIssueTasks("issue123", "user123", {
      sortBy: "priority",
      order: "asc",
    });

    expect(sortMock).toHaveBeenCalledWith({ priority: 1 });
  });

  it("devrait échouer si l'issue n'existe pas", async () => {
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    });

    const result = await tasksController.getIssueTasks("nonexistent", "user123");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });
});

describe("tasksController.getTaskById - Tests unitaires", () => {
  it("devrait retourner une tâche par ID", async () => {
    const mockTask = {
      _id: "task123",
      title: "Test Task",
      project: { _id: "project123" },
    };

    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    // 4 niveaux de populate pour matcher le controller
    Task.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockResolvedValue(mockTask),
          }),
        }),
      }),
    });
    Project.findById.mockResolvedValue(mockProject);

    const result = await tasksController.getTaskById("task123", "user123");

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockTask);
  });

  it("devrait échouer si la tâche n'existe pas", async () => {
    Task.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockResolvedValue(null),
          }),
        }),
      }),
    });

    const result = await tasksController.getTaskById("nonexistent", "user123");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Task not found");
  });

  it("devrait échouer si l'utilisateur n'est pas membre", async () => {
    const mockTask = {
      _id: "task123",
      project: { _id: "project123" },
    };

    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
    };

    Task.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockReturnValue({
            populate: vi.fn().mockResolvedValue(mockTask),
          }),
        }),
      }),
    });
    Project.findById.mockResolvedValue(mockProject);

    const result = await tasksController.getTaskById("task123", "user456");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});