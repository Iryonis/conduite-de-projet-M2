import { Router } from "express";
import {
  getAllProjects,
  getProjectById,
  addProject,
  updateProject,
  removeProject,
  addMember,
  removeMember,
  updateTestStatus,
  updateDocumentation,
} from "../controllers/projectsController.js";
import {
  getProjectReleases,
  getReleaseById,
  createRelease,
  updateRelease,
  deleteRelease,
} from "../controllers/releasesController.js";
import {
  getAllUsers,
  getUserById,
  registerUser,
  loginUser,
} from "../controllers/authController.js";
import {
  createIssue,
  updateIssue,
  closeIssue,
  assignIssue,
  getProjectIssues,
  getIssueById,
  reopenIssue,
  deleteIssue,
} from "../controllers/issuesController.js";
import {
  createTask,
  updateTask,
  deleteTask,
  getIssueTasks,
  getTaskById,
  closeTask,
  reopenTask,
} from "../controllers/tasksController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  validateRegister,
  validateLogin,
  validateProjectId,
  validateAddProject,
  validateUpdateProject,
  validateCreateIssue,
  validateUpdateIssue,
  validateAssignIssue,
  validateIssueId,
  validateProjectIdParam,
  validateCreateTask,
  validateUpdateTask,
  validateTaskId,
  validateIssueIdParam,
  validateReleaseId,
  validateCreateRelease,
  validateUpdateRelease,
} from "../middleware/validators.js";

const router = Router();

router.get("/", function (req, res) {
  res.status(200).json({
    status: "API is Working",
    message: "Welcome!",
  });
});

/**
 * @openapi
 * /projects:
 *   get:
 *     description: All projects
 *     responses:
 *       '200':
 *         description: Returns all the projects
 */

// Get all projects
router.route("/projects").get(async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const userId = req.user.id;
    const filters = {
      status: req.query.status,
      tags: req.query.tags ? req.query.tags.split(",") : undefined,
    };
    let responses = await getAllProjects(userId, filters);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /projects/{id}:
 *   get:
 *     description: Get project by ID
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the project to retrieve
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns the project with the specified ID
 */

// get project by ID
router.route("/projects/:id").get(validateProjectId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    let id = req.params.id;
    let responses = await getProjectById(id);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /projects:
 *   post:
 *     description: Add a new project
 *     responses:
 *       '201':
 *         description: Project created successfully
 */

// add project
router.route("/projects").post(validateAddProject, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const ownerId = req.user.id;
    let body = req.body;
    let responses = await addProject(body, ownerId);
    if (responses.success) {
      res.status(201).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

/**
 * @openapi
 * /projects/{id}:
 *   put:
 *     description: Update an existing project
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the project to update
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Project updated successfully
 */

// update project
router.route("/projects/:id").put(validateUpdateProject, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    let id = req.params.id;
    const userId = req.user.id;
    let updateData = req.body;
    let responses = await updateProject(id, updateData, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /projects/{id}:
 *   delete:
 *     description: Delete an existing project
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the project to delete
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Project deleted successfully
 */

// delete project
router.route("/projects/:id").delete(validateProjectId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    let id = req.params.id;
    const userId = req.user.id;
    let responses = await removeProject(id, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

// ========================================
// ROUTES POUR LA GESTION DES MEMBRES
// ========================================

// Add member to project
router.route("/projects/:id/members").post(async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const projectId = req.params.id;
    const requesterId = req.user.id;
    const { userId } = req.body;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "userId is required" });
    }

    let responses = await addMember(projectId, userId, requesterId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

// Remove member from project
router.route("/projects/:id/members/:userId").delete(async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const projectId = req.params.id;
    const requesterId = req.user.id;
    const userId = req.params.userId;

    let responses = await removeMember(projectId, userId, requesterId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

// ========================================
// ROUTES POUR LA GESTION DES TESTS ET DOCUMENTATION
// ========================================

/**
 * @openapi
 * /projects/{id}/test:
 *   patch:
 *     description: Update test status for a project
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the project
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Test status updated successfully
 */
router.route("/projects/:id/test").patch(async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const projectId = req.params.id;
    const userId = req.user.id;
    const { test } = req.body;

    if (test === undefined) {
      return res
        .status(400)
        .json({ success: false, message: "test field is required" });
    }

    let responses = await updateTestStatus(projectId, test, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

/**
 * @openapi
 * /projects/{id}/documentation:
 *   patch:
 *     description: Update documentation for a project
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the project
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Documentation updated successfully
 */
router.route("/projects/:id/documentation").patch(async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const projectId = req.params.id;
    const userId = req.user.id;
    const { documentation } = req.body;

    if (!documentation) {
      return res
        .status(400)
        .json({ success: false, message: "documentation field is required" });
    }

    let responses = await updateDocumentation(projectId, documentation, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

// ========================================
// ROUTES POUR LA GESTION DES RELEASES
// ========================================

/**
 * @openapi
 * /projects/{projectId}/releases:
 *   get:
 *     description: Get all releases for a project with optional filters
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         description: ID of the project
 *         schema:
 *           type: string
 *       - name: version
 *         in: query
 *         description: Filter by version
 *         schema:
 *           type: string
 *       - name: sortBy
 *         in: query
 *         description: Sort field (date, version, title)
 *         schema:
 *           type: string
 *       - name: order
 *         in: query
 *         description: Sort order (asc or desc)
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns all releases for the project
 */
router
  .route("/projects/:projectId/releases")
  .get(validateProjectIdParam, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const projectId = req.params.projectId;
      const userId = req.user.id;
      const filters = {
        version: req.query.version,
        sortBy: req.query.sortBy || "date",
        order: req.query.order || "desc",
      };

      let responses = await getProjectReleases(projectId, userId, filters);
      if (responses.success) {
        res.status(200).json(responses);
      } else {
        res.status(404).json(responses);
      }
    });
  });

/**
 * @openapi
 * /projects/{projectId}/releases:
 *   post:
 *     description: Create a new release for a project
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         description: ID of the project
 *         schema:
 *           type: string
 *     responses:
 *       '201':
 *         description: Release created successfully
 */
router
  .route("/projects/:projectId/releases")
  .post(validateCreateRelease, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const userId = req.user.id;
      let body = { ...req.body, projectId: req.params.projectId };
      let responses = await createRelease(body, userId);
      if (responses.success) {
        res.status(201).json(responses);
      } else {
        res.status(400).json(responses);
      }
    });
  });

/**
 * @openapi
 * /releases/{id}:
 *   get:
 *     description: Get release by ID
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the release to retrieve
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns the release with the specified ID
 */
router.route("/releases/:id").get(validateReleaseId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const releaseId = req.params.id;
    const userId = req.user.id;
    let responses = await getReleaseById(releaseId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /releases/{id}:
 *   put:
 *     description: Update an existing release
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the release to update
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Release updated successfully
 */
router.route("/releases/:id").put(validateUpdateRelease, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const releaseId = req.params.id;
    const userId = req.user.id;
    let updateData = req.body;
    let responses = await updateRelease(releaseId, updateData, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /releases/{id}:
 *   delete:
 *     description: Delete an existing release
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the release to delete
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Release deleted successfully
 */
router.route("/releases/:id").delete(validateReleaseId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const releaseId = req.params.id;
    const userId = req.user.id;
    let responses = await deleteRelease(releaseId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

// ========================================
// ROUTES POUR LA GESTION DES ISSUES
// ========================================

/**
 * @openapi
 * /projects/{projectId}/issues:
 *   get:
 *     description: Get all issues for a project with optional filters
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         description: ID of the project
 *         schema:
 *           type: string
 *       - name: status
 *         in: query
 *         description: Filter by status
 *         schema:
 *           type: string
 *       - name: assignedTo
 *         in: query
 *         description: Filter by assigned user ID
 *         schema:
 *           type: string
 *       - name: priority
 *         in: query
 *         description: Filter by priority
 *         schema:
 *           type: string
 *       - name: sortBy
 *         in: query
 *         description: Sort field (date, title, status, issueNumber, priority)
 *         schema:
 *           type: string
 *       - name: order
 *         in: query
 *         description: Sort order (asc or desc)
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns all issues for the project
 */
router
  .route("/projects/:projectId/issues")
  .get(validateProjectIdParam, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const projectId = req.params.projectId;
      const userId = req.user.id;
      const filters = {
        status: req.query.status,
        assignedTo: req.query.assignedTo,
        priority: req.query.priority,
        createdBy: req.query.createdBy,
        labels: req.query.labels ? req.query.labels.split(",") : undefined,
        sortBy: req.query.sortBy || "date",
        order: req.query.order || "desc",
      };

      let responses = await getProjectIssues(projectId, userId, filters);
      if (responses.success) {
        res.status(200).json(responses);
      } else {
        res.status(404).json(responses);
      }
    });
  });

/**
 * @openapi
 * /projects/{projectId}/issues:
 *   post:
 *     description: Create a new issue for a project
 *     parameters:
 *       - name: projectId
 *         in: path
 *         required: true
 *         description: ID of the project
 *         schema:
 *           type: string
 *     responses:
 *       '201':
 *         description: Issue created successfully
 */
router
  .route("/projects/:projectId/issues")
  .post(validateCreateIssue, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const userId = req.user.id;
      let body = { ...req.body, projectId: req.params.projectId };
      let responses = await createIssue(body, userId);
      if (responses.success) {
        res.status(201).json(responses);
      } else {
        res.status(400).json(responses);
      }
    });
  });

/**
 * @openapi
 * /issues/{id}:
 *   get:
 *     description: Get issue by ID
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the issue to retrieve
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns the issue with the specified ID
 */
router.route("/issues/:id").get(validateIssueId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const issueId = req.params.id;
    const userId = req.user.id;
    let responses = await getIssueById(issueId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /issues/{id}:
 *   put:
 *     description: Update an existing issue
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the issue to update
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Issue updated successfully
 */
router.route("/issues/:id").put(validateUpdateIssue, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const issueId = req.params.id;
    const userId = req.user.id;
    let updateData = req.body;
    let responses = await updateIssue(issueId, updateData, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /issues/{id}/close:
 *   patch:
 *     description: Close an issue
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the issue to close
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Issue closed successfully
 */
router.route("/issues/:id/close").patch(validateIssueId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const issueId = req.params.id;
    const userId = req.user.id;
    let responses = await closeIssue(issueId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

/**
 * @openapi
 * /issues/{id}/reopen:
 *   patch:
 *     description: Reopen a closed issue
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the issue to reopen
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Issue reopened successfully
 */
router.route("/issues/:id/reopen").patch(validateIssueId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const issueId = req.params.id;
    const userId = req.user.id;
    let responses = await reopenIssue(issueId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

/**
 * @openapi
 * /issues/{id}/assign:
 *   patch:
 *     description: Assign an issue to a user
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the issue to assign
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Issue assigned successfully
 */
router
  .route("/issues/:id/assign")
  .patch(validateAssignIssue, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const issueId = req.params.id;
      const userId = req.user.id;
      const { assignedTo } = req.body;
      let responses = await assignIssue(issueId, assignedTo, userId);
      if (responses.success) {
        res.status(200).json(responses);
      } else {
        res.status(400).json(responses);
      }
    });
  });

/**
 * @openapi
 * /issues/{id}:
 *   delete:
 *     description: Delete an existing issue
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the issue to delete
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Issue deleted successfully
 */
router.route("/issues/:id").delete(validateIssueId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const issueId = req.params.id;
    const userId = req.user.id;
    let responses = await deleteIssue(issueId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

// ========================================
// ROUTES POUR LA GESTION DES TÂCHES
// ========================================

/**
 * @openapi
 * /issues/{issueId}/tasks:
 *   get:
 *     description: Get all tasks for an issue with optional filters
 *     parameters:
 *       - name: issueId
 *         in: path
 *         required: true
 *         description: ID of the issue
 *         schema:
 *           type: string
 *       - name: status
 *         in: query
 *         description: Filter by status (todo, in_progress, done)
 *         schema:
 *           type: string
 *       - name: assignedTo
 *         in: query
 *         description: Filter by assigned user ID
 *         schema:
 *           type: string
 *       - name: priority
 *         in: query
 *         description: Filter by priority (low, medium, high, critical)
 *         schema:
 *           type: string
 *       - name: createdBy
 *         in: query
 *         description: Filter by creator user ID
 *         schema:
 *           type: string
 *       - name: sortBy
 *         in: query
 *         description: Sort field (date, title, status, priority, dueDate)
 *         schema:
 *           type: string
 *       - name: order
 *         in: query
 *         description: Sort order (asc or desc)
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns all tasks for the issue
 */
router
  .route("/issues/:issueId/tasks")
  .get(validateIssueIdParam, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const issueId = req.params.issueId;
      const userId = req.user.id;
      const filters = {
        status: req.query.status,
        assignedTo: req.query.assignedTo,
        priority: req.query.priority,
        createdBy: req.query.createdBy,
        sortBy: req.query.sortBy || "date",
        order: req.query.order || "desc",
      };

      let responses = await getIssueTasks(issueId, userId, filters);
      if (responses.success) {
        res.status(200).json(responses);
      } else {
        res.status(404).json(responses);
      }
    });
  });

/**
 * @openapi
 * /issues/{issueId}/tasks:
 *   post:
 *     description: Create a new task for an issue
 *     parameters:
 *       - name: issueId
 *         in: path
 *         required: true
 *         description: ID of the issue
 *         schema:
 *           type: string
 *     responses:
 *       '201':
 *         description: Task created successfully
 */
router
  .route("/issues/:issueId/tasks")
  .post(validateCreateTask, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const userId = req.user.id;
      let body = { ...req.body, issueId: req.params.issueId };
      let responses = await createTask(body, userId);
      if (responses.success) {
        res.status(201).json(responses);
      } else {
        res.status(400).json(responses);
      }
    });
  });

/**
 * @openapi
 * /tasks/{id}:
 *   get:
 *     description: Get task by ID
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the task to retrieve
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns the task with the specified ID
 */
router.route("/tasks/:id").get(validateTaskId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const taskId = req.params.id;
    const userId = req.user.id;
    let responses = await getTaskById(taskId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /tasks/{id}:
 *   put:
 *     description: Update an existing task
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the task to update
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Task updated successfully
 */
router.route("/tasks/:id").put(validateUpdateTask, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const taskId = req.params.id;
    const userId = req.user.id;
    let updateData = req.body;
    let responses = await updateTask(taskId, updateData, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /tasks/{id}:
 *   delete:
 *     description: Delete an existing task
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the task to delete
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Task deleted successfully
 */
router.route("/tasks/:id").delete(validateTaskId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const taskId = req.params.id;
    const userId = req.user.id;
    let responses = await deleteTask(taskId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(404).json(responses);
    }
  });
});

/**
 * @openapi
 * /tasks/{id}/close:
 *   patch:
 *     description: Close a task (set status to done)
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the task to close
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Task closed successfully
 */
router.route("/tasks/:id/close").patch(validateTaskId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const taskId = req.params.id;
    const userId = req.user.id;
    let responses = await closeTask(taskId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

/**
 * @openapi
 * /tasks/{id}/reopen:
 *   patch:
 *     description: Reopen a closed task (set status back to todo)
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the task to reopen
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Task reopened successfully
 */
router.route("/tasks/:id/reopen").patch(validateTaskId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const taskId = req.params.id;
    const userId = req.user.id;
    let responses = await reopenTask(taskId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

///////////////////////////////////////////////////////////////////////////////////

/**
 * @openapi
 * /users:
 *   get:
 *     description: Get all users
 *     responses:
 *       '200':
 *         description: Returns all users
 */
router.route("/users").get(async function (req, res) {
  let responses = await getAllUsers();
  if (responses.success) {
    res.status(200).json(responses);
  } else {
    res.status(404).json(responses);
  }
});

/**
 * @openapi
 * /users/{id}:
 *   get:
 *     description: Get user by ID
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: ID of the user to retrieve
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Returns the user with the specified ID
 */
router.route("/users/:id").get(async function (req, res) {
  let id = req.params.id;
  let responses = await getUserById(id);
  if (responses.success) {
    res.status(200).json(responses);
  } else {
    res.status(404).json(responses);
  }
});

/**
 * @openapi
 * /users/register:
 *   post:
 *     description: Register a new user
 *     responses:
 *       '201':
 *         description: User registered successfully
 */
router
  .route("/users/register")
  .post(validateRegister, async function (req, res) {
    let body = req.body;
    let responses = await registerUser(body);
    if (responses.success) {
      res.status(201).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });

/**
 * @openapi
 * /users/login:
 *   post:
 *     description: Login a user
 *     responses:
 *       '200':
 *         description: User logged in successfully
 */
router.route("/users/login").post(validateLogin, async function (req, res) {
  let { email, password } = req.body;
  let responses = await loginUser(email, password);
  if (responses.success) {
    res.status(200).json(responses);
  } else {
    res.status(401).json(responses);
  }
});

export default router;
