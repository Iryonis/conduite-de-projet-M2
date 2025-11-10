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

  body("describe")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("La description ne doit pas dépasser 500 caractères"),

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

  body("describe")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("La description ne doit pas dépasser 500 caractères"),

  handleValidationErrors,
];
