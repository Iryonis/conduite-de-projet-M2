/**
 * File Path: tests/unit/issuesController.unit.test.js
 *
 * Unit Tests for Issues Controller
 *
 * These tests verify the business logic for issue management in isolation using mocks.
 * They do not connect to a real database and focus only on controller behavior.
 *
 * Test Coverage:
 * - Issue creation with and without optional fields
 * - Automatic issueNumber generation (first issue and subsequent issues)
 * - Project flags and statistics updates on issue creation
 * - Issue update with editable field filtering and closedIssuesCount updates
 * - Issue deletion with project statistics updates
 * - Closing and reopening issues
 * - Assigning issues to project members
 * - Retrieving project issues with filters and sorting
 * - Retrieving a single issue by ID with access control
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Issue and Project models
vi.mock("../../src/models/issuesModel.js", () => {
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

import Issue from "../../src/models/issuesModel.js";
import Project from "../../src/models/projectsModel.js";
import * as issuesController from "../../src/controllers/issuesController.js";

beforeEach(() => {
  // Clear all mocks before each test to avoid cross-test interference
  vi.clearAllMocks();
});

describe("issuesController.createIssue - Unit Tests", () => {
  it("should create an issue successfully", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user123" }],
      stats: { issuesCount: 0 },
      issues: [],
      test: true,
      save: vi.fn().mockResolvedValue(true),
    };

    const mockLastIssue = {
      issueNumber: 5,
    };

    const mockIssue = {
      _id: "issue123",
      title: "New Issue",
      description: "Issue description",
      project: "project123",
      issueNumber: 6,
      createdBy: "user123",
      status: "todo",
    };

    Project.findById.mockResolvedValue(mockProject);
    Issue.findOne.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue(mockLastIssue),
      }),
    });
    Issue.create.mockResolvedValue(mockIssue);
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue(mockIssue),
        }),
      }),
    });

    const result = await issuesController.createIssue(
      {
        projectId: "project123",
        title: "New Issue",
        description: "Issue description",
      },
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockIssue);
    expect(Issue.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "New Issue",
        description: "Issue description",
        project: "project123",
        issueNumber: 6,
        createdBy: "user123",
        status: "todo",
      }),
    );
    expect(mockProject.save).toHaveBeenCalled();
  });

  it("should generate issueNumber 1 for the first issue", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
      stats: { issuesCount: 0 },
      issues: [],
      test: true,
      save: vi.fn().mockResolvedValue(true),
    };

    Project.findById.mockResolvedValue(mockProject);
    Issue.findOne.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue(null), // No previous issue
      }),
    });
    Issue.create.mockResolvedValue({ _id: "issue123", issueNumber: 1 });
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue({ _id: "issue123" }),
        }),
      }),
    });

    await issuesController.createIssue(
      {
        projectId: "project123",
        title: "First Issue",
        description: "Description",
      },
      "user123",
    );

    expect(Issue.create).toHaveBeenCalledWith(
      expect.objectContaining({
        issueNumber: 1,
      }),
    );
  });

  it("should fail if the project does not exist", async () => {
    Project.findById.mockResolvedValue(null);

    const result = await issuesController.createIssue(
      {
        projectId: "nonexistent",
        title: "Issue",
        description: "Description",
      },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Project not found");
    expect(Issue.create).not.toHaveBeenCalled();
  });

  it("should fail if the user is not a member of the project", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);

    const result = await issuesController.createIssue(
      {
        projectId: "project123",
        title: "Issue",
        description: "Description",
      },
      "user456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });

  it("should create an issue with all optional fields", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
      stats: { issuesCount: 0 },
      issues: [],
      test: true,
      save: vi.fn().mockResolvedValue(true),
    };

    Project.findById.mockResolvedValue(mockProject);
    Issue.findOne.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue(null),
      }),
    });
    Issue.create.mockResolvedValue({ _id: "issue123" });
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue({ _id: "issue123" }),
        }),
      }),
    });

    await issuesController.createIssue(
      {
        projectId: "project123",
        title: "Complete Issue",
        description: "Full description",
        priority: "critical",
        labels: ["bug", "urgent"],
        assignedTo: "user456",
      },
      "user123",
    );

    expect(Issue.create).toHaveBeenCalledWith(
      expect.objectContaining({
        priority: "critical",
        labels: ["bug", "urgent"],
        assignedTo: "user456",
      }),
    );
  });

  it("should set test to false after creation", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
      stats: { issuesCount: 0 },
      issues: [],
      test: true,
      save: vi.fn().mockResolvedValue(true),
    };

    Project.findById.mockResolvedValue(mockProject);
    Issue.findOne.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue(null),
      }),
    });
    Issue.create.mockResolvedValue({ _id: "issue123" });
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue({ _id: "issue123" }),
        }),
      }),
    });

    await issuesController.createIssue(
      {
        projectId: "project123",
        title: "Issue",
        description: "Description",
      },
      "user123",
    );

    expect(mockProject.test).toBe(false);
    expect(mockProject.save).toHaveBeenCalled();
  });
});

describe("issuesController.updateIssue - Unit Tests", () => {
  it("should update an issue", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user123" }],
    };

    const mockIssue = {
      _id: "issue123",
      title: "Original Title",
      status: "todo",
      project: mockProject,
    };

    const mockUpdatedIssue = {
      _id: "issue123",
      title: "Updated Title",
      status: "todo",
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);
    Issue.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue(mockUpdatedIssue),
        }),
      }),
    });

    const result = await issuesController.updateIssue(
      "issue123",
      { title: "Updated Title" },
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockUpdatedIssue);
  });

  it("should filter updatable fields", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "todo",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);
    Issue.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue({}),
        }),
      }),
    });

    await issuesController.updateIssue(
      "issue123",
      {
        title: "New Title",
        project: "newproject",
        createdBy: "newuser",
        issueNumber: 999,
      },
      "user123",
    );

    expect(Issue.findByIdAndUpdate).toHaveBeenCalledWith(
      "issue123",
      expect.objectContaining({ title: "New Title" }),
      expect.anything(),
    );

    expect(Issue.findByIdAndUpdate).not.toHaveBeenCalledWith(
      "issue123",
      expect.objectContaining({ project: expect.anything() }),
      expect.anything(),
    );
  });

  it("should fail if the issue does not exist", async () => {
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    });

    const result = await issuesController.updateIssue(
      "nonexistent",
      { title: "Updated" },
      "user123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });

  it("should increment closedIssuesCount when status changes to done", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "in_progress",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);
    Issue.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue({ status: "done" }),
        }),
      }),
    });

    await issuesController.updateIssue(
      "issue123",
      { status: "done" },
      "user123",
    );

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      "project123",
      expect.objectContaining({
        $inc: { "stats.closedIssuesCount": 1 },
      }),
    );
  });

  it("should decrement closedIssuesCount when status changes from done to another value", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "done",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);
    Issue.findByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue({ status: "todo" }),
        }),
      }),
    });

    await issuesController.updateIssue(
      "issue123",
      { status: "todo" },
      "user123",
    );

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      "project123",
      expect.objectContaining({
        $inc: { "stats.closedIssuesCount": -1 },
      }),
    );
  });
});

describe("issuesController.deleteIssue - Unit Tests", () => {
  it("should delete an issue", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "todo",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });
    Issue.findByIdAndDelete.mockResolvedValue(mockIssue);
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await issuesController.deleteIssue("issue123", "user123");

    expect(result.success).toBe(true);
    expect(result.message).toBe("Issue deleted successfully");
    expect(Issue.findByIdAndDelete).toHaveBeenCalledWith("issue123");
  });

  it("should fail if the issue does not exist", async () => {
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    });

    const result = await issuesController.deleteIssue("nonexistent", "user123");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });

  it("should decrement issuesCount and closedIssuesCount if the issue was closed", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "done",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });
    Issue.findByIdAndDelete.mockResolvedValue(mockIssue);
    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    await issuesController.deleteIssue("issue123", "user123");

    expect(Project.findByIdAndUpdate).toHaveBeenCalledWith(
      "project123",
      expect.objectContaining({
        $inc: {
          "stats.issuesCount": -1,
          "stats.closedIssuesCount": -1,
        },
      }),
    );
  });
});

describe("issuesController.closeIssue - Unit Tests", () => {
  it("should close an issue", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "todo",
      project: mockProject,
      save: vi.fn().mockResolvedValue(true),
    };

    const mockClosedIssue = {
      _id: "issue123",
      status: "done",
      closedAt: new Date(),
      project: mockProject,
    };

    // First call to retrieve the issue
    Issue.findById.mockReturnValueOnce({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    // Second call after save() to return the updated issue
    Issue.findById.mockReturnValueOnce({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue(mockClosedIssue),
        }),
      }),
    });

    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await issuesController.closeIssue("issue123", "user123");

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("done");
    expect(result.data.closedAt).toBeDefined();
  });

  it("should fail if the issue is already closed", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "done",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    const result = await issuesController.closeIssue("issue123", "user123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already done/i);
  });
});

describe("issuesController.reopenIssue - Unit Tests", () => {
  it("should reopen a closed issue", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "done",
      closedAt: new Date(),
      project: mockProject,
      save: vi.fn().mockResolvedValue(true),
    };

    const mockReopenedIssue = {
      _id: "issue123",
      status: "todo",
      closedAt: null,
      project: mockProject,
    };

    // First call to retrieve the closed issue
    Issue.findById.mockReturnValueOnce({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    // Second call after save() to return the reopened issue
    Issue.findById.mockReturnValueOnce({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue(mockReopenedIssue),
        }),
      }),
    });

    Project.findByIdAndUpdate.mockResolvedValue(mockProject);

    const result = await issuesController.reopenIssue("issue123", "user123");

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("todo");
    expect(result.data.closedAt).toBeNull();
  });

  it("should fail if the issue is already open", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssue = {
      _id: "issue123",
      status: "todo",
      project: mockProject,
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    const result = await issuesController.reopenIssue("issue123", "user123");

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already open/i);
  });
});

describe("issuesController.assignIssue - Unit Tests", () => {
  it("should assign an issue to a user", async () => {
    const mockProject = {
      _id: "project123",
      owner: "owner123",
      members: [{ user: "user456" }],
    };

    const mockIssue = {
      _id: "issue123",
      project: mockProject,
      save: vi.fn().mockResolvedValue(true),
    };

    const mockAssignedIssue = {
      _id: "issue123",
      assignedTo: "user456",
      project: mockProject,
    };

    // First call to retrieve the issue
    Issue.findById.mockReturnValueOnce({
      populate: vi.fn().mockResolvedValue(mockIssue),
    });

    // Second call after save() to return the updated issue
    Issue.findById.mockReturnValueOnce({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue(mockAssignedIssue),
        }),
      }),
    });

    const result = await issuesController.assignIssue(
      "issue123",
      "user456",
      "owner123",
    );

    expect(result.success).toBe(true);
    expect(result.data.assignedTo).toBe("user456");
  });

  it("should fail if the assigned user is not a member of the project", async () => {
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

    const result = await issuesController.assignIssue(
      "issue123",
      "user999",
      "owner123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/must be a member of the project/i);
  });
});

describe("issuesController.getProjectIssues - Unit Tests", () => {
  it("should return all issues of a project", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    const mockIssues = [
      { _id: "issue1", title: "Issue 1" },
      { _id: "issue2", title: "Issue 2" },
    ];

    Project.findById.mockResolvedValue(mockProject);
    Issue.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue(mockIssues),
        }),
      }),
    });

    const result = await issuesController.getProjectIssues(
      "project123",
      "user123",
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockIssues);
    expect(result.total).toBe(2);
  });

  it("should filter by status", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    Issue.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: vi.fn().mockResolvedValue([]),
        }),
      }),
    });

    await issuesController.getProjectIssues("project123", "user123", {
      status: "done",
    });

    expect(Issue.find).toHaveBeenCalledWith(
      expect.objectContaining({ status: "done" }),
    );
  });

  it("should sort by issueNumber", async () => {
    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Project.findById.mockResolvedValue(mockProject);
    const sortMock = vi.fn().mockResolvedValue([]);
    Issue.find.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          sort: sortMock,
        }),
      }),
    });

    await issuesController.getProjectIssues("project123", "user123", {
      sortBy: "issueNumber",
      order: "asc",
    });

    expect(sortMock).toHaveBeenCalledWith({ issueNumber: 1 });
  });
});

describe("issuesController.getIssueById - Unit Tests", () => {
  it("should return an issue by ID", async () => {
    const mockIssue = {
      _id: "issue123",
      title: "Test Issue",
      project: { _id: "project123" },
    };

    const mockProject = {
      _id: "project123",
      owner: "user123",
      members: [],
    };

    Issue.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue(mockIssue),
        }),
      }),
    });
    Project.findById.mockResolvedValue(mockProject);

    const result = await issuesController.getIssueById("issue123", "user123");

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockIssue);
  });

  it("should fail if the issue does not exist", async () => {
    Issue.findById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          populate: vi.fn().mockResolvedValue(null),
        }),
      }),
    });

    const result = await issuesController.getIssueById("nonexistent", "user123");

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });
});
