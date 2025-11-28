/**
 * @openapi
 * components:
 *   schemas:
 *     Project:
 *       type: object
 *       required:
 *         - name
 *         - description
 *       properties:
 *         _id:
 *           type: string
 *           description: Auto-generated project ID
 *         name:
 *           type: string
 *           description: Project name
 *         description:
 *           type: string
 *           description: Project description
 *         status:
 *           type: string
 *           enum: [active, archived, completed]
 *           description: Project status
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *           description: Project tags
 *         owner:
 *           type: string
 *           description: Owner user ID
 *         members:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               user:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [developer, designer, manager]
 *         test:
 *           type: boolean
 *           description: Test status
 *         documentation:
 *           type: string
 *           description: Project documentation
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
 *         - project
 *       properties:
 *         _id:
 *           type: string
 *         version:
 *           type: string
 *           pattern: '^[vV]\d+\.\d+\.\d+$'
 *           description: Version format (V1.0.0 or v1.0.0)
 *         title:
 *           type: string
 *         description:
 *           type: string
 *         url:
 *           type: string
 *         project:
 *           type: string
 *         createdBy:
 *           type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *     Issue:
 *       type: object
 *       required:
 *         - title
 *         - project
 *       properties:
 *         _id:
 *           type: string
 *         title:
 *           type: string
 *         description:
 *           type: string
 *         status:
 *           type: string
 *           enum: [open, in_progress, closed, resolved]
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         project:
 *           type: string
 *         assignedTo:
 *           type: string
 *         createdBy:
 *           type: string
 *         issueNumber:
 *           type: number
 *         labels:
 *           type: array
 *           items:
 *             type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         closedAt:
 *           type: string
 *           format: date-time
 *     Task:
 *       type: object
 *       required:
 *         - title
 *         - issue
 *       properties:
 *         _id:
 *           type: string
 *         title:
 *           type: string
 *         description:
 *           type: string
 *         status:
 *           type: string
 *           enum: [todo, in_progress, done]
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         issue:
 *           type: string
 *         assignedTo:
 *           type: string
 *         createdBy:
 *           type: string
 *         dueDate:
 *           type: string
 *           format: date-time
 *         createdAt:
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
 *         name:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         password:
 *           type: string
 *           format: password
 *         createdAt:
 *           type: string
 *           format: date-time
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
