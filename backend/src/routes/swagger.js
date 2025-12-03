/**
 * @openapi
 * components:
 *   schemas:
 *     Project:
 *       type: object
 *       required:
 *         - name
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated project ID
 *         name:
 *           type: string
 *           description: Project name
 *         description:
 *           type: string
 *           description: Project description (optional)
 *         status:
 *           type: string
 *           enum: [active, archived, in_progress, completed, on_hold]
 *           default: active
 *           description: Project status
 *         owner:
 *           type: string
 *           description: Owner user ID (ObjectId)
 *         members:
 *           type: array
 *           description: Project members
 *           items:
 *             type: object
 *             properties:
 *               user:
 *                 type: string
 *                 description: User ID (ObjectId)
 *               joinedAt:
 *                 type: string
 *                 format: date-time
 *                 description: Date when user joined the project
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *           description: Project tags
 *         stats:
 *           type: object
 *           description: Project statistics
 *           properties:
 *             tasksCount:
 *               type: number
 *               default: 0
 *             closedTasksCount:
 *               type: number
 *               default: 0
 *             issuesCount:
 *               type: number
 *               default: 0
 *             closedIssuesCount:
 *               type: number
 *               default: 0
 *         test:
 *           type: boolean
 *           default: false
 *           description: Test status flag
 *         documentation:
 *           type: object
 *           description: Documentation URLs by category
 *           properties:
 *             user:
 *               type: array
 *               items:
 *                 type: string
 *               description: User documentation URLs
 *             admin:
 *               type: array
 *               items:
 *                 type: string
 *               description: Admin documentation URLs
 *             dev:
 *               type: array
 *               items:
 *                 type: string
 *               description: Developer documentation URLs
 *         issues:
 *           type: array
 *           items:
 *             type: string
 *           description: Array of Issue IDs (ObjectIds)
 *         tasks:
 *           type: array
 *           items:
 *             type: string
 *           description: Array of Task IDs (ObjectIds)
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     Release:
 *       type: object
 *       required:
 *         - version
 *         - title
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated release ID
 *         version:
 *           type: string
 *           pattern: '^[vV]\d+\.\d+\.\d+$'
 *           description: Version format (V1.0.0 or v1.0.0)
 *           example: V1.0.0
 *         title:
 *           type: string
 *           description: Release title
 *         description:
 *           type: string
 *           description: Release description (optional)
 *         url:
 *           type: string
 *           description: Release URL (optional)
 *         project:
 *           type: string
 *           description: Project ID (ObjectId)
 *         createdBy:
 *           type: string
 *           description: Creator user ID (ObjectId)
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     Issue:
 *       type: object
 *       required:
 *         - title
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated issue ID
 *         title:
 *           type: string
 *           description: Issue title
 *         description:
 *           type: string
 *           description: Issue description (optional)
 *         issueNumber:
 *           type: number
 *           description: Unique issue number within the project
 *         status:
 *           type: string
 *           enum: [todo, in_progress, done]
 *           default: todo
 *           description: Issue status
 *         project:
 *           type: string
 *           description: Project ID (ObjectId)
 *         assignedTo:
 *           type: string
 *           description: Assigned user ID (ObjectId, optional)
 *         createdBy:
 *           type: string
 *           description: Creator user ID (ObjectId)
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *           default: medium
 *           description: Issue priority
 *         labels:
 *           type: array
 *           items:
 *             type: string
 *           description: Issue labels
 *         closedAt:
 *           type: string
 *           format: date-time
 *           description: Date when issue was closed (optional)
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     Task:
 *       type: object
 *       required:
 *         - title
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated task ID
 *         title:
 *           type: string
 *           description: Task title
 *         description:
 *           type: string
 *           description: Task description (optional)
 *         status:
 *           type: string
 *           enum: [todo, in_progress, done]
 *           default: todo
 *           description: Task status
 *         issue:
 *           type: string
 *           description: Parent Issue ID (ObjectId)
 *         project:
 *           type: string
 *           description: Project ID (ObjectId, denormalized)
 *         assignedTo:
 *           type: string
 *           description: Assigned user ID (ObjectId, optional)
 *         createdBy:
 *           type: string
 *           description: Creator user ID (ObjectId)
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *           default: medium
 *           description: Task priority
 *         dueDate:
 *           type: string
 *           format: date-time
 *           description: Due date (optional)
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     User:
 *       type: object
 *       required:
 *         - name
 *         - email
 *         - password
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated user ID
 *         name:
 *           type: string
 *           description: User's full name
 *         email:
 *           type: string
 *           format: email
 *           description: User's email (unique)
 *         password:
 *           type: string
 *           format: password
 *           description: User's password (hashed)
 *         projects:
 *           type: array
 *           items:
 *             type: string
 *           description: Array of Project IDs the user belongs to
 *     Error:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   responses:
 *     UnauthorizedError:
 *       description: Access token is missing or invalid
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     NotFoundError:
 *       description: The specified resource was not found
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     BadRequestError:
 *       description: Invalid request data
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 * tags:
 *   - name: Authentication
 *     description: User authentication and authorization
 *   - name: Projects
 *     description: Project management operations
 *   - name: Members
 *     description: Project members management
 *   - name: Releases
 *     description: Release version management
 *   - name: Issues
 *     description: Issue tracking and management
 *   - name: Tasks
 *     description: Task management within issues
 */

export default {};
