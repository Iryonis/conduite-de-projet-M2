/**
 * Request Validation Middleware
 *
 * This module provides comprehensive input validation for all API endpoints using express-validator.
 *
 * Features:
 * - Field-level validation (type, format, length, patterns)
 * - Data sanitization (trim, normalize)
 * - Detailed error messages for client feedback
 * - Validation chains for authentication, projects, issues, tasks, and releases
 *
 * All validators follow the pattern:
 * 1. Define validation rules using express-validator chains
 * 2. Apply handleValidationErrors middleware to process results
 * 3. Return 400 with detailed errors if validation fails
 */

import { body, param, validationResult } from "express-validator";

/**
 * Middleware to check for validation errors
 *
 * Processes validation results from express-validator chains.
 * Returns 400 with detailed error information if validation fails.
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} 400 response with validation errors, or calls next()
 */
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation error",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

// ==========================================
// AUTHENTICATION VALIDATIONS
// ==========================================

/**
 * Validation chain for user registration
 * Validates name, email format, and password strength
 */
export const validateRegister = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Email must be valid")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters")
    .matches(/\d/)
    .withMessage("Password must contain at least one number")
    .matches(/[a-zA-Z]/)
    .withMessage("Password must contain at least one letter"),

  handleValidationErrors,
];

/**
 * Validation chain for user login
 * Validates email format and password presence
 */
export const validateLogin = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Email must be valid")
    .normalizeEmail(),

  body("password").notEmpty().withMessage("Password is required"),

  handleValidationErrors,
];

// ==========================================
// PROJECT VALIDATIONS
// ==========================================

/**
 * Validation chain for project ID parameter
 * Validates MongoDB ObjectId format
 */
export const validateProjectId = [
  param("id")
    .notEmpty()
    .withMessage("Project ID is required")
    .isMongoId()
    .withMessage("Project ID is not valid"),

  handleValidationErrors,
];

/**
 * Validation chain for creating a new project
 * Validates project name, status, and tags
 */
export const validateAddProject = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Project name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters"),

  body("status")
    .optional()
    .isIn(["active", "archived", "in_progress", "completed", "on_hold"])
    .withMessage("Invalid status"),

  body("tags").optional().isArray().withMessage("Tags must be an array"),

  handleValidationErrors,
];

/**
 * Validation chain for updating an existing project
 * Validates project ID parameter and optional update fields
 */
export const validateUpdateProject = [
  param("id")
    .notEmpty()
    .withMessage("Project ID is required")
    .isMongoId()
    .withMessage("Project ID is not valid"),

  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Description must not exceed 1000 characters"),

  body("status")
    .optional()
    .isIn(["active", "archived", "in_progress", "completed", "on_hold"])
    .withMessage("Invalid status"),

  body("tags").optional().isArray().withMessage("Tags must be an array"),

  handleValidationErrors,
];

// ==========================================
// ISSUE VALIDATIONS
// ==========================================

/**
 * Validation chain for issue ID parameter
 * Validates MongoDB ObjectId format
 */
export const validateIssueId = [
  param("id")
    .notEmpty()
    .withMessage("Issue ID is required")
    .isMongoId()
    .withMessage("Issue ID is not valid"),

  handleValidationErrors,
];

/**
 * Validation chain for creating a new issue
 * Validates project ID, title, description, priority, labels, and assignment
 */
export const validateCreateIssue = [
  param("projectId")
    .notEmpty()
    .withMessage("Project ID is required")
    .isMongoId()
    .withMessage("Project ID is not valid"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Issue title is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Title must be between 2 and 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Description must not exceed 1000 characters"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Invalid priority"),

  body("labels").optional().isArray().withMessage("Labels must be an array"),

  body("assignedTo")
    .optional()
    .isMongoId()
    .withMessage("Assigned user ID is not valid"),

  handleValidationErrors,
];

/**
 * Validation chain for updating an existing issue
 * Validates issue ID and optional update fields
 */
export const validateUpdateIssue = [
  param("id")
    .notEmpty()
    .withMessage("Issue ID is required")
    .isMongoId()
    .withMessage("Issue ID is not valid"),

  body("title")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Title must be between 2 and 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Description must not exceed 1000 characters"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Invalid priority"),

  body("labels").optional().isArray().withMessage("Labels must be an array"),

  handleValidationErrors,
];

/**
 * Validation chain for assigning an issue to a user
 * Validates issue ID and assigned user ID
 */
export const validateAssignIssue = [
  param("id")
    .notEmpty()
    .withMessage("Issue ID is required")
    .isMongoId()
    .withMessage("Issue ID is not valid"),

  body("assignedTo")
    .notEmpty()
    .withMessage("Assigned user ID is required")
    .isMongoId()
    .withMessage("Assigned user ID is not valid"),

  handleValidationErrors,
];

/**
 * Validation chain for project ID as route parameter
 * Used for issue-related routes that require project context
 */
export const validateProjectIdParam = [
  param("projectId")
    .notEmpty()
    .withMessage("Project ID is required")
    .isMongoId()
    .withMessage("Project ID is not valid"),

  handleValidationErrors,
];

// ==========================================
// TASK VALIDATIONS
// ==========================================

/**
 * Validation chain for task ID parameter
 * Validates MongoDB ObjectId format
 */
export const validateTaskId = [
  param("id")
    .notEmpty()
    .withMessage("Task ID is required")
    .isMongoId()
    .withMessage("Task ID is not valid"),

  handleValidationErrors,
];

/**
 * Validation chain for creating a new task
 * Validates issue ID, title, description, priority, assignment, and due date
 */
export const validateCreateTask = [
  param("issueId")
    .notEmpty()
    .withMessage("Issue ID is required")
    .isMongoId()
    .withMessage("Issue ID is not valid"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Task title is required")
    .isLength({ min: 2, max: 200 })
    .withMessage("Title must be between 2 and 200 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage("Description must not exceed 5000 characters"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Invalid priority"),

  body("assignedTo")
    .optional()
    .isMongoId()
    .withMessage("Assigned user ID is not valid"),

  body("dueDate")
    .optional()
    .isISO8601()
    .withMessage("Due date must be a valid date"),

  handleValidationErrors,
];

/**
 * Validation chain for updating an existing task
 * Validates task ID and optional update fields including status
 */
export const validateUpdateTask = [
  param("id")
    .notEmpty()
    .withMessage("Task ID is required")
    .isMongoId()
    .withMessage("Task ID is not valid"),

  body("title")
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage("Title must be between 2 and 200 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage("Description must not exceed 5000 characters"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Invalid priority"),

  body("status")
    .optional()
    .isIn(["todo", "in_progress", "done"])
    .withMessage("Invalid status"),

  body("assignedTo")
    .optional()
    .isMongoId()
    .withMessage("Assigned user ID is not valid"),

  body("dueDate")
    .optional()
    .isISO8601()
    .withMessage("Due date must be a valid date"),

  handleValidationErrors,
];

/**
 * Validation chain for issue ID as route parameter
 * Used for task-related routes that require issue context
 */
export const validateIssueIdParam = [
  param("issueId")
    .notEmpty()
    .withMessage("Issue ID is required")
    .isMongoId()
    .withMessage("Issue ID is not valid"),

  handleValidationErrors,
];

// ==========================================
// RELEASE VALIDATIONS
// ==========================================

/**
 * Validation chain for release ID parameter
 * Validates MongoDB ObjectId format
 */
export const validateReleaseId = [
  param("id")
    .notEmpty()
    .withMessage("Release ID is required")
    .isMongoId()
    .withMessage("Release ID is not valid"),

  handleValidationErrors,
];

/**
 * Validation chain for creating a new release
 * Validates project ID, version, title, description, and URL
 */
export const validateCreateRelease = [
  param("projectId")
    .notEmpty()
    .withMessage("Project ID is required")
    .isMongoId()
    .withMessage("Project ID is not valid"),

  body("version")
    .trim()
    .notEmpty()
    .withMessage("Version is required")
    .isLength({ min: 1, max: 50 })
    .withMessage("Version must be between 1 and 50 characters"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Title must be between 2 and 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Description must not exceed 1000 characters"),

  body("url").optional().trim().isURL().withMessage("URL must be valid"),

  handleValidationErrors,
];

/**
 * Validation chain for updating an existing release
 * Validates release ID and optional update fields
 */
export const validateUpdateRelease = [
  param("id")
    .notEmpty()
    .withMessage("Release ID is required")
    .isMongoId()
    .withMessage("Release ID is not valid"),

  body("version")
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("Version must be between 1 and 50 characters"),

  body("title")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Title must be between 2 and 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Description must not exceed 1000 characters"),

  body("url").optional().trim().isURL().withMessage("URL must be valid"),

  handleValidationErrors,
];
