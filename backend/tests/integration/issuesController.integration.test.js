// tests/integration/issuesController.integration.test.js

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import User from "../../src/models/userModel.js";
import Project from "../../src/models/projectsModel.js";
import Issue from "../../src/models/issuesModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as issuesController from "../../src/controllers/issuesController.js";
import * as authController from "../../src/controllers/authController.js";
import * as projectsController from "../../src/controllers/projectsController.js";

let testUser1, testUser2, testProject;

beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
  await Project.syncIndexes?.();
  await Issue.syncIndexes?.();
});

afterAll(async () => {
  await closeTestDB();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Project.deleteMany({});
  await Issue.deleteMany({});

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
      description: "For testing issues",
    },
    testUser1._id,
  );
  testProject = projectResult.data;
});

describe("issuesController.createIssue - Tests d'intégration", () => {
  it("devrait créer une issue avec tous les champs", async () => {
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

    // Vérifier dans la BD
    const issueInDb = await Issue.findById(result.data._id);
    expect(issueInDb).toBeTruthy();
    expect(issueInDb.title).toBe("Critical Bug");
  });

  it("devrait créer une issue avec les champs minimaux", async () => {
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

  it("devrait générer des issueNumbers incrémentaux", async () => {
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

  it("devrait mettre à jour les statistiques du projet", async () => {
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

  it("devrait échouer si le projet n'existe pas", async () => {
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

  it("devrait échouer si l'utilisateur n'est pas membre du projet", async () => {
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

  it("devrait mettre test à false après création", async () => {
    // Mettre test à true d'abord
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

describe("issuesController.updateIssue - Tests d'intégration", () => {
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

  it("devrait mettre à jour le titre de l'issue", async () => {
    const result = await issuesController.updateIssue(
      issueId,
      { title: "Updated Title" },
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.title).toBe("Updated Title");
    expect(result.data.description).toBe("Original description");
  });

  it("devrait mettre à jour plusieurs champs", async () => {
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

  it("devrait mettre à jour closedIssuesCount si status change à done", async () => {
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

  it("devrait décrémenter closedIssuesCount si status change de done à autre", async () => {
    // Fermer d'abord l'issue
    await issuesController.updateIssue(
      issueId,
      { status: "done" },
      testUser1._id,
    );

    // Rouvrir l'issue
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

  it("devrait échouer si l'issue n'existe pas", async () => {
    const result = await issuesController.updateIssue(
      "507f1f77bcf86cd799439011",
      { title: "Updated" },
      testUser1._id,
    );

    expect(result.success).toBe(false);
    expect(result.message).toBe("Issue not found");
  });

  it("devrait mettre test à false après modification", async () => {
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

describe("issuesController.deleteIssue - Tests d'intégration", () => {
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

  it("devrait supprimer une issue", async () => {
    const result = await issuesController.deleteIssue(issueId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.message).toBe("Issue deleted successfully");

    // Vérifier que l'issue n'existe plus
    const issueInDb = await Issue.findById(issueId);
    expect(issueInDb).toBeNull();
  });

  it("devrait mettre à jour les statistiques du projet", async () => {
    await issuesController.deleteIssue(issueId, testUser1._id);

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.issuesCount).toBe(0);
    expect(updatedProject.issues).toHaveLength(0);
  });

  it("devrait décrémenter closedIssuesCount si issue était fermée", async () => {
    // Fermer l'issue d'abord
    await issuesController.closeIssue(issueId, testUser1._id);

    // Supprimer l'issue
    await issuesController.deleteIssue(issueId, testUser1._id);

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.issuesCount).toBe(0);
    expect(updatedProject.stats.closedIssuesCount).toBe(0);
  });
});

describe("issuesController.closeIssue - Tests d'intégration", () => {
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

  it("devrait fermer une issue", async () => {
    const result = await issuesController.closeIssue(issueId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("done");
    expect(result.data.closedAt).toBeDefined();

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.closedIssuesCount).toBe(1);
  });

  it("devrait échouer si l'issue est déjà fermée", async () => {
    await issuesController.closeIssue(issueId, testUser1._id);

    const result = await issuesController.closeIssue(issueId, testUser1._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already done/i);
  });
});

describe("issuesController.reopenIssue - Tests d'intégration", () => {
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

  it("devrait rouvrir une issue fermée", async () => {
    const result = await issuesController.reopenIssue(issueId, testUser1._id);

    expect(result.success).toBe(true);
    expect(result.data.status).toBe("todo");
    expect(result.data.closedAt).toBeNull();

    const updatedProject = await Project.findById(testProject._id);
    expect(updatedProject.stats.closedIssuesCount).toBe(0);
  });

  it("devrait échouer si l'issue est déjà ouverte", async () => {
    await issuesController.reopenIssue(issueId, testUser1._id);

    const result = await issuesController.reopenIssue(issueId, testUser1._id);

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already open/i);
  });
});

describe("issuesController.assignIssue - Tests d'intégration", () => {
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

    // Ajouter user2 au projet
    await projectsController.addMember(
      testProject._id,
      testUser2._id,
      testUser1._id,
    );
  });

  it("devrait assigner une issue à un utilisateur", async () => {
    const result = await issuesController.assignIssue(
      issueId,
      testUser2._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data.assignedTo._id.toString()).toBe(testUser2._id.toString());
  });

  it("devrait permettre de réassigner une issue", async () => {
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

describe("issuesController.getProjectIssues - Tests d'intégration", () => {
  beforeEach(async () => {
    // Créer plusieurs issues avec différents statuts et priorités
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

    // Mettre à jour les statuts via updateIssue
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

  it("devrait retourner toutes les issues d'un projet", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(3);
    expect(result.total).toBe(3);
  });

  it("devrait filtrer par statut", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { status: "todo" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].status).toBe("todo");
  });

  it("devrait filtrer par priorité", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { priority: "high" },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].priority).toBe("high");
  });

  it("devrait filtrer par labels", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { labels: ["bug"] },
    );

    expect(result.success).toBe(true);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].labels).toContain("bug");
  });

  it("devrait trier par issueNumber", async () => {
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

  it("devrait trier par titre", async () => {
    const result = await issuesController.getProjectIssues(
      testProject._id,
      testUser1._id,
      { sortBy: "title", order: "asc" },
    );

    expect(result.success).toBe(true);
    expect(result.data[0].title).toBe("Issue 1");
  });
});

describe("Scénarios complexes avec issues", () => {
  it("devrait gérer le workflow complet d'une issue", async () => {
    // Créer l'issue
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

    // Passer en in_progress
    const progressResult = await issuesController.updateIssue(
      issueId,
      { status: "in_progress" },
      testUser1._id,
    );
    expect(progressResult.data.status).toBe("in_progress");

    // Fermer l'issue
    const closeResult = await issuesController.closeIssue(
      issueId,
      testUser1._id,
    );
    expect(closeResult.data.status).toBe("done");

    // Rouvrir l'issue
    const reopenResult = await issuesController.reopenIssue(
      issueId,
      testUser1._id,
    );
    expect(reopenResult.data.status).toBe("todo");
  });

  it("devrait maintenir l'intégrité des statistiques du projet", async () => {
    // Créer 5 issues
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

    // Fermer 3 issues
    await issuesController.closeIssue(issues[0]._id, testUser1._id);
    await issuesController.closeIssue(issues[1]._id, testUser1._id);
    await issuesController.closeIssue(issues[2]._id, testUser1._id);

    project = await Project.findById(testProject._id);
    expect(project.stats.closedIssuesCount).toBe(3);

    // Supprimer 1 issue fermée
    await issuesController.deleteIssue(issues[0]._id, testUser1._id);

    project = await Project.findById(testProject._id);
    expect(project.stats.issuesCount).toBe(4);
    expect(project.stats.closedIssuesCount).toBe(2);
  });
});