import User from "../models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../config/jwt.js";

// Get all users (for debug)
export async function getAllUsers() {
  try {
    let total = await User.countDocuments({});
    let limit = parseInt(total);

    const users = await User.find().limit(limit);
    return {
      success: true,
      data: users,
      total: total.toString(),
    };
  } catch (err) {
    return { success: false, message: "Users not found " + err.message };
  }
}

// Get user by ID
export async function getUserById(id) {
  try {
    const user = await User.findById(id).select("-password");

    if (!user) {
      return { success: false, message: "User not found" };
    }

    return {
      success: true,
      data: user,
    };
  } catch (err) {
    return {
      success: false,
      message: "Error retrieving user: " + err.message,
    };
  }
}

// Register - Inscription avec génération de token
export async function registerUser(body) {
  try {
    const { name, email, password } = body;

    // Vérifier que tous les champs sont présents
    if (!name || !email || !password) {
      return {
        success: false,
        message:
          "Veuillez fournir tous les champs requis (name, email, password).",
      };
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return {
        success: false,
        message: "Un compte avec cet email existe déjà.",
      };
    }

    // Créer l'utilisateur (le password sera hashé automatiquement)
    const user = await User.create({ name, email, password });

    // Générer le token JWT
    const token = jwt.sign({ id: user._id, iat: Date.now() }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
      algorithm: "HS256",
    });

    // Retourner l'utilisateur SANS le password + le token
    return {
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
        },
        token,
      },
    };
  } catch (err) {
    return {
      success: false,
      message: "Erreur lors de l'inscription: " + err.message,
    };
  }
}

// Login - Connexion avec token
export async function loginUser(email, password) {
  try {
    // Vérifier que email et password sont fournis
    if (!email || !password) {
      return {
        success: false,
        message: "Email et mot de passe requis.",
      };
    }

    // Trouver l'utilisateur avec le password (select explicite si défini à false dans le modèle)
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return {
        success: false,
        message: "Email ou mot de passe incorrect.",
      };
    }

    // Comparer les mots de passe
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return {
        success: false,
        message: "Email ou mot de passe incorrect.",
      };
    }

    // Générer le token JWT
    const token = jwt.sign({ id: user._id, iat: Date.now() }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
      algorithm: "HS256",
    });

    // Retourner l'utilisateur SANS le password + le token
    return {
      success: true,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
        },
        token,
      },
    };
  } catch (err) {
    return {
      success: false,
      message: "Erreur lors de la connexion: " + err.message,
    };
  }
}
