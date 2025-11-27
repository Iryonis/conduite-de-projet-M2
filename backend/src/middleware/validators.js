import { body, param, validationResult } from "express-validator";

// Middleware pour vérifier les erreurs de validation
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Erreur de validation",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

// ==========================================
// VALIDATIONS POUR L'AUTHENTIFICATION
// ==========================================

export const validateRegister = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Le nom est requis")
    .isLength({ min: 2, max: 50 })
    .withMessage("Le nom doit contenir entre 2 et 50 caractères"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("L'email est requis")
    .isEmail()
    .withMessage("L'email doit être valide")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("Le mot de passe est requis")
    .isLength({ min: 6 })
    .withMessage("Le mot de passe doit contenir au moins 6 caractères")
    .matches(/\d/)
    .withMessage("Le mot de passe doit contenir au moins un chiffre")
    .matches(/[a-zA-Z]/)
    .withMessage("Le mot de passe doit contenir au moins une lettre"),

  handleValidationErrors,
];

export const validateLogin = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("L'email est requis")
    .isEmail()
    .withMessage("L'email doit être valide")
    .normalizeEmail(),

  body("password").notEmpty().withMessage("Le mot de passe est requis"),

  handleValidationErrors,
];

// ==========================================
// VALIDATIONS POUR LES PROJETS
// ==========================================

export const validateProjectId = [
  param("id")
    .notEmpty()
    .withMessage("L'ID du projet est requis")
    .isMongoId()
    .withMessage("L'ID du projet n'est pas valide"),

  handleValidationErrors,
];

export const validateAddProject = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Le nom du projet est requis")
    .isLength({ min: 2, max: 100 })
    .withMessage("Le nom doit contenir entre 2 et 100 caractères"),

  body("status")
    .optional()
    .isIn(["active", "archived", "in_progress", "completed", "on_hold"])
    .withMessage("Statut invalide"),

  body("tags")
    .optional()
    .isArray()
    .withMessage("Les tags doivent être un tableau"),

  handleValidationErrors,
];

export const validateUpdateProject = [
  param("id")
    .notEmpty()
    .withMessage("L'ID du projet est requis")
    .isMongoId()
    .withMessage("L'ID du projet n'est pas valide"),

  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Le nom doit contenir entre 2 et 100 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("La description ne doit pas dépasser 1000 caractères"),

  body("status")
    .optional()
    .isIn(["active", "archived", "in_progress", "completed", "on_hold"])
    .withMessage("Statut invalide"),

  body("tags")
    .optional()
    .isArray()
    .withMessage("Les tags doivent être un tableau"),

  handleValidationErrors,
];

// ==========================================
// VALIDATIONS POUR LES ISSUES
// ==========================================

export const validateIssueId = [
  param("id")
    .notEmpty()
    .withMessage("L'ID de l'issue est requis")
    .isMongoId()
    .withMessage("L'ID de l'issue n'est pas valide"),

  handleValidationErrors,
];

export const validateCreateIssue = [
  param("projectId")
    .notEmpty()
    .withMessage("L'ID du projet est requis")
    .isMongoId()
    .withMessage("L'ID du projet n'est pas valide"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Le titre de l'issue est requis")
    .isLength({ min: 2, max: 100 })
    .withMessage("Le titre doit contenir entre 2 et 100 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("La description ne doit pas dépasser 1000 caractères"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Priorité invalide"),

  body("labels")
    .optional()
    .isArray()
    .withMessage("Les labels doivent être un tableau"),

  body("assignedTo")
    .optional()
    .isMongoId()
    .withMessage("L'ID de l'utilisateur assigné n'est pas valide"),

  handleValidationErrors,
];

export const validateUpdateIssue = [
  param("id")
    .notEmpty()
    .withMessage("L'ID de l'issue est requis")
    .isMongoId()
    .withMessage("L'ID de l'issue n'est pas valide"),

  body("title")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Le titre doit contenir entre 2 et 100 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("La description ne doit pas dépasser 1000 caractères"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Priorité invalide"),

  body("labels")
    .optional()
    .isArray()
    .withMessage("Les labels doivent être un tableau"),

  handleValidationErrors,
];

export const validateAssignIssue = [
  param("id")
    .notEmpty()
    .withMessage("L'ID de l'issue est requis")
    .isMongoId()
    .withMessage("L'ID de l'issue n'est pas valide"),

  body("assignedTo")
    .notEmpty()
    .withMessage("L'ID de l'utilisateur assigné est requis")
    .isMongoId()
    .withMessage("L'ID de l'utilisateur assigné n'est pas valide"),

  handleValidationErrors,
];

export const validateProjectIdParam = [
  param("projectId")
    .notEmpty()
    .withMessage("L'ID du projet est requis")
    .isMongoId()
    .withMessage("L'ID du projet n'est pas valide"),

  handleValidationErrors,
];

// ==========================================
// VALIDATIONS POUR LES TÂCHES
// ==========================================

export const validateTaskId = [
  param("id")
    .notEmpty()
    .withMessage("L'ID de la tâche est requis")
    .isMongoId()
    .withMessage("L'ID de la tâche n'est pas valide"),

  handleValidationErrors,
];

export const validateCreateTask = [
  param("issueId")
    .notEmpty()
    .withMessage("L'ID de l'issue est requis")
    .isMongoId()
    .withMessage("L'ID de l'issue n'est pas valide"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Le titre de la tâche est requis")
    .isLength({ min: 2, max: 200 })
    .withMessage("Le titre doit contenir entre 2 et 200 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage("La description ne doit pas dépasser 5000 caractères"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Priorité invalide"),

  body("assignedTo")
    .optional()
    .isMongoId()
    .withMessage("L'ID de l'utilisateur assigné n'est pas valide"),

  body("dueDate")
    .optional()
    .isISO8601()
    .withMessage("La date d'échéance doit être une date valide"),

  handleValidationErrors,
];

export const validateUpdateTask = [
  param("id")
    .notEmpty()
    .withMessage("L'ID de la tâche est requis")
    .isMongoId()
    .withMessage("L'ID de la tâche n'est pas valide"),

  body("title")
    .optional()
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage("Le titre doit contenir entre 2 et 200 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage("La description ne doit pas dépasser 5000 caractères"),

  body("priority")
    .optional()
    .isIn(["low", "medium", "high", "critical"])
    .withMessage("Priorité invalide"),

  body("status")
    .optional()
    .isIn(["todo", "in_progress", "done"])
    .withMessage("Statut invalide"),

  body("assignedTo")
    .optional()
    .isMongoId()
    .withMessage("L'ID de l'utilisateur assigné n'est pas valide"),

  body("dueDate")
    .optional()
    .isISO8601()
    .withMessage("La date d'échéance doit être une date valide"),

  handleValidationErrors,
];

export const validateIssueIdParam = [
  param("issueId")
    .notEmpty()
    .withMessage("L'ID de l'issue est requis")
    .isMongoId()
    .withMessage("L'ID de l'issue n'est pas valide"),

  handleValidationErrors,
];

// ==========================================
// VALIDATIONS POUR LES RELEASES
// ==========================================

export const validateReleaseId = [
  param("id")
    .notEmpty()
    .withMessage("L'ID de la release est requis")
    .isMongoId()
    .withMessage("L'ID de la release n'est pas valide"),

  handleValidationErrors,
];

export const validateCreateRelease = [
  param("projectId")
    .notEmpty()
    .withMessage("L'ID du projet est requis")
    .isMongoId()
    .withMessage("L'ID du projet n'est pas valide"),

  body("version")
    .trim()
    .notEmpty()
    .withMessage("La version est requise")
    .isLength({ min: 1, max: 50 })
    .withMessage("La version doit contenir entre 1 et 50 caractères"),

  body("title")
    .trim()
    .notEmpty()
    .withMessage("Le titre est requis")
    .isLength({ min: 2, max: 100 })
    .withMessage("Le titre doit contenir entre 2 et 100 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("La description ne doit pas dépasser 1000 caractères"),

  body("url").optional().trim().isURL().withMessage("L'URL doit être valide"),

  handleValidationErrors,
];

export const validateUpdateRelease = [
  param("id")
    .notEmpty()
    .withMessage("L'ID de la release est requis")
    .isMongoId()
    .withMessage("L'ID de la release n'est pas valide"),

  body("version")
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("La version doit contenir entre 1 et 50 caractères"),

  body("title")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Le titre doit contenir entre 2 et 100 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("La description ne doit pas dépasser 1000 caractères"),

  body("url").optional().trim().isURL().withMessage("L'URL doit être valide"),

  handleValidationErrors,
];
