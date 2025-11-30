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
  unassignIssue,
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
  unassignTask,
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

/**
 * @openapi
 * /:
 *   get:
 *     tags:
 *       - Health
 *     summary: API Health Check
 *     description: Check if the API is running
 *     responses:
 *       200:
 *         description: API is working
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: API is Working
 *                 message:
 *                   type: string
 *                   example: Welcome!
 */
router.get("/", function (req, res) {
  res.status(200).json({
    status: "API is Working",
    message: "Welcome!",
  });
});

// ========================================
// PROJECT ROUTES
// ========================================

/**
 * @openapi
 * /projects:
 *   get:
 *     tags:
 *       - Projects
 *     summary: Get all projects
 *     description: Retrieve all projects accessible by the authenticated user
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, archived, completed]
 *         description: Filter by project status
 *       - in: query
 *         name: tags
 *         schema:
 *           type: string
 *         description: Filter by tags (comma-separated)
 *     responses:
 *       200:
 *         description: List of projects
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Project'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Projects
 *     summary: Get project by ID
 *     description: Retrieve a specific project by its ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     responses:
 *       200:
 *         description: Project details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Project'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Projects
 *     summary: Create a new project
 *     description: Add a new project to the system
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *             properties:
 *               name:
 *                 type: string
 *                 example: My New Project
 *               description:
 *                 type: string
 *                 example: Project description
 *               status:
 *                 type: string
 *                 enum: [active, archived, completed]
 *                 default: active
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["web", "mobile"]
 *     responses:
 *       201:
 *         description: Project created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Project'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Projects
 *     summary: Update a project
 *     description: Update an existing project's details
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [active, archived, completed]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Project updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Project'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Projects
 *     summary: Delete a project
 *     description: Delete an existing project (owner only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     responses:
 *       200:
 *         description: Project deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Project'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
// MEMBER MANAGEMENT ROUTES
// ========================================

/**
 * @openapi
 * /projects/{id}/members:
 *   post:
 *     tags:
 *       - Members
 *     summary: Add member to project
 *     description: Add a new member to a project (owner only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *                 description: ID of the user to add
 *               role:
 *                 type: string
 *                 enum: [developer, designer, manager]
 *                 default: developer
 *     responses:
 *       200:
 *         description: Member added successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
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

/**
 * @openapi
 * /projects/{id}/members/{userId}:
 *   delete:
 *     tags:
 *       - Members
 *     summary: Remove member from project
 *     description: Remove a member from a project (owner only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID to remove
 *     responses:
 *       200:
 *         description: Member removed successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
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
 *     tags:
 *       - Projects
 *     summary: Update test status
 *     description: Update the test status for a project
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - test
 *             properties:
 *               test:
 *                 type: boolean
 *                 description: Test status
 *                 example: true
 *     responses:
 *       200:
 *         description: Test status updated successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Projects
 *     summary: Update documentation
 *     description: Update the documentation for a project
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - documentation
 *             properties:
 *               documentation:
 *                 type: string
 *                 description: Documentation content (URL or text)
 *                 example: https://docs.example.com/my-project
 *     responses:
 *       200:
 *         description: Documentation updated successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Releases
 *     summary: Get all releases for a project
 *     description: Retrieve all releases for a specific project with optional filters and sorting
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *       - in: query
 *         name: version
 *         schema:
 *           type: string
 *         description: Filter by version (e.g., V1.0.0)
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [date, version, title]
 *           default: date
 *         description: Field to sort by
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: List of releases
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Release'
 *                 total:
 *                   type: number
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Releases
 *     summary: Create a new release
 *     description: Create a new release for a project (owner or member only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - version
 *               - title
 *             properties:
 *               version:
 *                 type: string
 *                 pattern: '^[vV]\d+\.\d+\.\d+$'
 *                 description: Version format (V1.0.0 or v1.0.0)
 *                 example: V1.0.0
 *               title:
 *                 type: string
 *                 example: Initial Release
 *               description:
 *                 type: string
 *                 example: First stable release with core features
 *               url:
 *                 type: string
 *                 example: https://github.com/user/repo/releases/tag/v1.0.0
 *     responses:
 *       201:
 *         description: Release created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Release'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Releases
 *     summary: Get release by ID
 *     description: Retrieve a specific release by its ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Release ID
 *     responses:
 *       200:
 *         description: Release details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Release'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Releases
 *     summary: Update a release
 *     description: Update an existing release (owner or member only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Release ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               version:
 *                 type: string
 *                 pattern: '^[vV]\d+\.\d+\.\d+$'
 *                 example: V1.0.1
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               url:
 *                 type: string
 *     responses:
 *       200:
 *         description: Release updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Release'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Releases
 *     summary: Delete a release
 *     description: Delete an existing release (owner only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Release ID
 *     responses:
 *       200:
 *         description: Release deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Release'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Issues
 *     summary: Get all issues for a project
 *     description: Retrieve all issues for a specific project with filters and sorting
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [open, in_progress, closed, resolved]
 *       - in: query
 *         name: assignedTo
 *         schema:
 *           type: string
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [date, title, status, issueNumber, priority]
 *           default: date
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: List of issues
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Issue'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Issues
 *     summary: Create a new issue
 *     description: Create a new issue for a project
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 example: Bug in login page
 *               description:
 *                 type: string
 *                 example: Users cannot log in with correct credentials
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *                 default: medium
 *               labels:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["bug", "authentication"]
 *     responses:
 *       201:
 *         description: Issue created successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Issues
 *     summary: Get issue by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Issue details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Issue'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Issues
 *     summary: Update an issue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *               labels:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Issue updated successfully
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Issues
 *     summary: Close an issue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Issue closed successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Issues
 *     summary: Reopen an issue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Issue reopened successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Issues
 *     summary: Assign an issue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - assignedTo
 *             properties:
 *               assignedTo:
 *                 type: string
 *                 description: User ID to assign
 *     responses:
 *       200:
 *         description: Issue assigned successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 * /issues/{id}/unassign:
 *   patch:
 *     tags:
 *       - Issues
 *     summary: Unassign an issue
 *     description: Remove the assigned user from an issue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Issue ID
 *     responses:
 *       200:
 *         description: Issue unassigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Issue'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 */
router
  .route("/issues/:id/unassign")
  .patch(validateIssueId, async (req, res) => {
    let token = req.headers["authorization"];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "No token provided" });
    }
    await requireAuth(req, res, async () => {
      const issueId = req.params.id;
      const userId = req.user.id;
      let responses = await unassignIssue(issueId, userId);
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
 *     tags:
 *       - Issues
 *     summary: Delete an issue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Issue deleted successfully
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Tasks
 *     summary: Get all tasks for an issue
 *     description: Retrieve all tasks for a specific issue with filters and sorting
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: issueId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [todo, in_progress, done]
 *       - in: query
 *         name: assignedTo
 *         schema:
 *           type: string
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *       - in: query
 *         name: createdBy
 *         schema:
 *           type: string
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [date, title, status, priority, dueDate]
 *           default: date
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: List of tasks
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Task'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Tasks
 *     summary: Create a new task
 *     description: Create a new task for an issue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: issueId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 example: Fix database connection
 *               description:
 *                 type: string
 *                 example: Update connection string and test
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *                 default: medium
 *               assignedTo:
 *                 type: string
 *                 description: User ID to assign
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *                 example: 2025-12-31T23:59:59.999Z
 *     responses:
 *       201:
 *         description: Task created successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Tasks
 *     summary: Get task by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Task details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Task'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Tasks
 *     summary: Update a task
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [todo, in_progress, done]
 *               priority:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *               assignedTo:
 *                 type: string
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Task updated successfully
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Tasks
 *     summary: Delete a task
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Tasks
 *     summary: Close a task
 *     description: Set task status to done
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Task closed successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
 *     tags:
 *       - Tasks
 *     summary: Reopen a task
 *     description: Set task status back to todo
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Task reopened successfully
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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

/**
 * @openapi
 * /tasks/{id}/unassign:
 *   patch:
 *     tags:
 *       - Tasks
 *     summary: Unassign a task
 *     description: Remove the assigned user from a task
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *     responses:
 *       200:
 *         description: Task unassigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Task'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
 */
router.route("/tasks/:id/unassign").patch(validateTaskId, async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const taskId = req.params.id;
    const userId = req.user.id;
    let responses = await unassignTask(taskId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

/**
 * @openapi
 * /users:
 *   get:
 *     tags:
 *       - Authentication
 *     summary: Get all users
 *     description: Retrieve a list of all registered users
 *     responses:
 *       200:
 *         description: List of users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/User'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Authentication
 *     summary: Get user by ID
 *     description: Retrieve a specific user by their ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       404:
 *         $ref: '#/components/responses/NotFoundError'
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
 *     tags:
 *       - Authentication
 *     summary: Register a new user
 *     description: Create a new user account
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123!
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         $ref: '#/components/responses/BadRequestError'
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
 *     tags:
 *       - Authentication
 *     summary: Login user
 *     description: Authenticate user and get JWT token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123!
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 token:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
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
