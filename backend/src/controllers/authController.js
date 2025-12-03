/**
 * Authentication Controller
 *
 * Handles all user authentication and user management operations:
 * - User registration with automatic password hashing
 * - User login with JWT token generation
 * - User retrieval by ID
 * - List all users (for debugging/admin purposes)
 *
 * All authentication uses JWT tokens with configurable expiration.
 * Passwords are hashed using bcrypt with 10 salt rounds.
 */

import User from "../models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../config/jwt.js";

/**
 * Get all users
 *
 * Retrieves a list of all registered users.
 * Primarily used for debugging and admin panels.
 *
 * @async
 * @returns {Object} Success response with users array or error message
 * @returns {boolean} returns.success - Operation success status
 * @returns {Array} returns.data - Array of user objects
 * @returns {string} returns.total - Total number of users
 */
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

/**
 * Get user by ID
 *
 * Retrieves a specific user's information by their MongoDB ObjectId.
 * Password field is excluded from the response for security.
 *
 * @async
 * @param {string} id - User's MongoDB ObjectId
 * @returns {Object} Success response with user data or error message
 * @returns {boolean} returns.success - Operation success status
 * @returns {Object} returns.data - User object (without password)
 */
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

/**
 * Register a new user
 *
 * Creates a new user account with the provided credentials.
 * Password is automatically hashed by the User model's pre-save hook.
 * Generates and returns a JWT token immediately after successful registration.
 *
 * @async
 * @param {Object} body - Request body with user data
 * @param {string} body.name - User's display name
 * @param {string} body.email - User's email (must be unique)
 * @param {string} body.password - User's password (will be hashed automatically)
 * @returns {Object} Success response with user data and JWT token, or error message
 * @returns {boolean} returns.success - Operation success status
 * @returns {Object} returns.data - Contains user object and JWT token
 * @returns {Object} returns.data.user - User data without password
 * @returns {string} returns.data.token - JWT authentication token
 */
export async function registerUser(body) {
  try {
    const { name, email, password } = body;

    // Validate that all required fields are present
    if (!name || !email || !password) {
      return {
        success: false,
        message: "Please provide all required fields (name, email, password).",
      };
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return {
        success: false,
        message: "An account with this email already exists.",
      };
    }

    // Create user (password will be automatically hashed by the model)
    const user = await User.create({ name, email, password });

    // Generate JWT token
    const token = jwt.sign({ id: user._id, iat: Date.now() }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
      algorithm: "HS256",
    });

    // Return user WITHOUT password + token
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
      message: "Registration error: " + err.message,
    };
  }
}

/**
 * Login user
 *
 * Authenticates a user with email and password.
 * Compares provided password with hashed password stored in database.
 * Generates and returns a JWT token upon successful authentication.
 *
 * @async
 * @param {string} email - User's email address
 * @param {string} password - User's password (plain text)
 * @returns {Object} Success response with user data and JWT token, or error message
 * @returns {boolean} returns.success - Operation success status
 * @returns {Object} returns.data - Contains user object and JWT token
 * @returns {Object} returns.data.user - User data without password
 * @returns {string} returns.data.token - JWT authentication token
 */
export async function loginUser(email, password) {
  try {
    // Validate that email and password are provided
    if (!email || !password) {
      return {
        success: false,
        message: "Email and password required.",
      };
    }

    // Find user with password (explicit select if hidden by default in model)
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return {
        success: false,
        message: "Invalid email or password.",
      };
    }

    // Compare passwords using bcrypt
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return {
        success: false,
        message: "Invalid email or password.",
      };
    }

    // Generate JWT token
    const token = jwt.sign({ id: user._id, iat: Date.now() }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
      algorithm: "HS256",
    });

    // Return user WITHOUT password + token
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
      message: "Login error: " + err.message,
    };
  }
}
