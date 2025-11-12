import { Router } from "express";
import {
  getAllProjects,
  getProjectById,
  addProject,
  updateProject,
  removeProject,
  addMember,
  removeMember,
  updateMemberRole,
} from "../controllers/projectsController.js";
import {
  getAllUsers,
  registerUser,
  loginUser,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  validateRegister,
  validateLogin,
  validateProjectId,
  validateAddProject,
  validateUpdateProject,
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
    const userId = req.user.id; // ID de l'utilisateur depuis le token
    const filters = {
      status: req.query.status,
      visibility: req.query.visibility,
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
    const ownerId = req.user.id; // ID de l'utilisateur depuis le token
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
    let updateData = req.body; // Tout le body comme updateData
    let responses = await updateProject(id, updateData);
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
    let responses = await removeProject(id);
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
    const { userId, role } = req.body;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "userId is required" });
    }

    let responses = await addMember(projectId, userId, role);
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
    const userId = req.params.userId;

    let responses = await removeMember(projectId, userId);
    if (responses.success) {
      res.status(200).json(responses);
    } else {
      res.status(400).json(responses);
    }
  });
});

// Update member role
router.route("/projects/:id/members/:userId").patch(async (req, res) => {
  let token = req.headers["authorization"];
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  await requireAuth(req, res, async () => {
    const projectId = req.params.id;
    const userId = req.params.userId;
    const { role } = req.body;

    if (!role) {
      return res
        .status(400)
        .json({ success: false, message: "role is required" });
    }

    let responses = await updateMemberRole(projectId, userId, role);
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
