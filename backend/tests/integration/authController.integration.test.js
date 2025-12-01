/**
 * File Path: tests/integration/authController.integration.test.js
 *
 * This file contains integration tests for the authentication controller.
 * It tests:
 *  - User registration (registerUser)
 *  - User login (loginUser)
 *  - Retrieving all users (getAllUsers)
 *
 * The tests run against an in-memory MongoDB instance using mongodb-memory-server
 * to ensure a realistic environment without touching a real database.
 */

import { JWT_SECRET } from "../../src/config/jwt.js";

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import jwt from "jsonwebtoken";
import User from "../../src/models/userModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as authController from "../../src/controllers/authController.js";

/**
 * Global test setup:
 * - Connect to the in-memory test database.
 * - Synchronize indexes for the User model (ensures unique constraints etc.).
 */
beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
});

/**
 * Global teardown:
 * - Close the in-memory database connection and stop the server.
 */
afterAll(async () => {
  await closeTestDB();
});

/**
 * Before each test:
 * - Clear all users from the collection to ensure isolation between tests.
 */
beforeEach(async () => {
  await User.deleteMany({});
});

/**
 * ======================================================================
 * authController.registerUser - Integration Tests
 * ======================================================================
 */
describe("authController.registerUser - Integration Tests", () => {
  /**
   * Should create a new user with a hashed password and return a JWT.
   */
  it("should create a new user with hashed password", async () => {
    const userData = {
      name: "John Doe",
      email: "john@example.com",
      password: "SecurePass123",
    };

    const result = await authController.registerUser(userData);

    expect(result.success).toBe(true);
    expect(result.data.user.name).toBe("John Doe");
    expect(result.data.user.email).toBe("john@example.com");
    // Password should not be returned in the response payload
    expect(result.data.user).not.toHaveProperty("password");
    expect(result.data.token).toBeTruthy();

    // Verify password is hashed in the database
    const userInDb = await User.findById(result.data.user._id);
    expect(userInDb.password).not.toBe("SecurePass123");
    expect(userInDb.password).toMatch(/^\$2[aby]\$/); // bcrypt hash format
  });

  /**
   * Should prevent creating multiple accounts with the same email.
   */
  it("should prevent duplicate email accounts", async () => {
    const userData = {
      name: "User One",
      email: "duplicate@example.com",
      password: "Pass123",
    };

    // First creation should succeed
    const result1 = await authController.registerUser(userData);
    expect(result1.success).toBe(true);

    // Second attempt with the same email should fail
    const result2 = await authController.registerUser({
      name: "User Two",
      email: "duplicate@example.com",
      password: "DifferentPass456",
    });

    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/already exists/i);

    // Ensure only one user with that email exists in the database
    const count = await User.countDocuments({ email: "duplicate@example.com" });
    expect(count).toBe(1);
  });

  /**
   * Should generate a valid JWT token that can be verified with JWT_SECRET.
   */
  it("should generate valid JWT token", async () => {
    const result = await authController.registerUser({
      name: "Token User",
      email: "token@example.com",
      password: "Pass123",
    });

    expect(result.success).toBe(true);
    const token = result.data.token;

    // Verify token is valid and contains the correct user id
    const decoded = jwt.verify(token, JWT_SECRET);
    expect(decoded.id).toBe(result.data.user._id.toString());
  });

  /**
   * Should fail when required fields (e.g., email) are missing.
   */
  it("should fail with invalid data", async () => {
    const result = await authController.registerUser({
      name: "Test",
      // email missing
      password: "Pass123",
    });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/required fields/i);
  });
});

/**
 * ======================================================================
 * authController.loginUser - Integration Tests
 * ======================================================================
 */
describe("authController.loginUser - Integration Tests", () => {
  /**
   * Before each login test, create a valid test user.
   */
  beforeEach(async () => {
    await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "CorrectPassword123",
    });
  });

  /**
   * Should successfully log in with correct credentials and return a token.
   */
  it("should login with correct credentials", async () => {
    const result = await authController.loginUser(
      "test@example.com",
      "CorrectPassword123",
    );

    expect(result.success).toBe(true);
    expect(result.data.user.email).toBe("test@example.com");
    // Password should not be exposed in response
    expect(result.data.user).not.toHaveProperty("password");
    expect(result.data.token).toBeTruthy();

    // Verify the JWT token
    const decoded = jwt.verify(result.data.token, JWT_SECRET);
    expect(decoded.id).toBe(result.data.user._id.toString());
  });

  /**
   * Should fail when trying to log in with an email that does not exist.
   */
  it("should fail with non-existent email", async () => {
    const result = await authController.loginUser(
      "nonexistent@example.com",
      "AnyPassword123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid email or password/i);
  });

  /**
   * Should fail when password is incorrect.
   */
  it("should fail with incorrect password", async () => {
    const result = await authController.loginUser(
      "test@example.com",
      "WrongPassword456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid email or password/i);
  });

  /**
   * Should fail when email or password fields are empty.
   */
  it("should fail with empty fields", async () => {
    const result1 = await authController.loginUser("", "password");
    expect(result1.success).toBe(false);
    expect(result1.message).toMatch(/required/i);

    const result2 = await authController.loginUser("test@example.com", "");
    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/required/i);
  });

  /**
   * Should allow multiple successive logins and return different tokens.
   */
  it("should allow multiple successive logins", async () => {
    const result1 = await authController.loginUser(
      "test@example.com",
      "CorrectPassword123",
    );

    const result2 = await authController.loginUser(
      "test@example.com",
      "CorrectPassword123",
    );

    expect(result1.success).toBe(true);
    expect(result2.success).toBe(true);
    // Each login should produce a different JWT token (different iat, etc.)
    expect(result1.data.token).not.toBe(result2.data.token);
  });
});

/**
 * ======================================================================
 * authController.getAllUsers - Integration Tests
 * ======================================================================
 */
describe("authController.getAllUsers - Integration Tests", () => {
  /**
   * Should return all users when multiple users exist in the database.
   */
  it("should return all users", async () => {
    // Create multiple users
    await authController.registerUser({
      name: "User 1",
      email: "user1@example.com",
      password: "Pass123",
    });
    await authController.registerUser({
      name: "User 2",
      email: "user2@example.com",
      password: "Pass123",
    });
    await authController.registerUser({
      name: "User 3",
      email: "user3@example.com",
      password: "Pass123",
    });

    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data.length).toBe(3);
    // total is returned as a string in the controller response
    expect(result.total).toBe("3");
  });

  /**
   * Should return an empty list and total "0" when there are no users.
   */
  it("should return empty list if no users", async () => {
    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data.length).toBe(0);
    expect(result.total).toBe("0");
  });

  /**
   * Should include hashed passwords in the user objects returned.
   * Note: This might be acceptable for internal/admin usage,
   * but in a real public API you would typically NOT expose password hashes.
   */
  it("should include hashed passwords for users", async () => {
    await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "Pass123",
    });

    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data[0].password).toBeTruthy();
    expect(result.data[0].password).toMatch(/^\$2[aby]\$/); // bcrypt hash format
  });
});
