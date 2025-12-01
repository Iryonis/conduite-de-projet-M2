// tests/integration/authController.integration.test.js
import { JWT_SECRET } from "../../src/config/jwt.js";

import { describe, it, expect, beforeEach, beforeAll, afterAll } from "vitest";
import jwt from "jsonwebtoken";
import User from "../../src/models/userModel.js";
import { connectTestDB, closeTestDB } from "../helpers/setupTestDB.js";
import * as authController from "../../src/controllers/authController.js";

beforeAll(async () => {
  await connectTestDB();
  await User.syncIndexes();
});

afterAll(async () => {
  await closeTestDB();
});

beforeEach(async () => {
  await User.deleteMany({});
});

describe("authController.registerUser - Integration Tests", () => {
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
    expect(result.data.user).not.toHaveProperty("password");
    expect(result.data.token).toBeTruthy();

    // Verify password is hashed in database
    const userInDb = await User.findById(result.data.user._id);
    expect(userInDb.password).not.toBe("SecurePass123");
    expect(userInDb.password).toMatch(/^\$2[aby]\$/); // bcrypt format
  });

  it("should prevent duplicate email accounts", async () => {
    const userData = {
      name: "User One",
      email: "duplicate@example.com",
      password: "Pass123",
    };

    // First creation
    const result1 = await authController.registerUser(userData);
    expect(result1.success).toBe(true);

    // Duplicate attempt
    const result2 = await authController.registerUser({
      name: "User Two",
      email: "duplicate@example.com",
      password: "DifferentPass456",
    });

    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/already exists/i);

    // Verify only one user exists
    const count = await User.countDocuments({ email: "duplicate@example.com" });
    expect(count).toBe(1);
  });

  it("should generate valid JWT token", async () => {
    const result = await authController.registerUser({
      name: "Token User",
      email: "token@example.com",
      password: "Pass123",
    });

    expect(result.success).toBe(true);
    const token = result.data.token;

    // Verify token is valid
    const decoded = jwt.verify(token, JWT_SECRET);
    expect(decoded.id).toBe(result.data.user._id.toString());
  });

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

describe("authController.loginUser - Integration Tests", () => {
  beforeEach(async () => {
    // Create test user before each test
    await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "CorrectPassword123",
    });
  });

  it("should login with correct credentials", async () => {
    const result = await authController.loginUser(
      "test@example.com",
      "CorrectPassword123",
    );

    expect(result.success).toBe(true);
    expect(result.data.user.email).toBe("test@example.com");
    expect(result.data.user).not.toHaveProperty("password");
    expect(result.data.token).toBeTruthy();

    // Verify token
    const decoded = jwt.verify(result.data.token, JWT_SECRET);
    expect(decoded.id).toBe(result.data.user._id.toString());
  });

  it("should fail with non-existent email", async () => {
    const result = await authController.loginUser(
      "nonexistent@example.com",
      "AnyPassword123",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid email or password/i);
  });

  it("should fail with incorrect password", async () => {
    const result = await authController.loginUser(
      "test@example.com",
      "WrongPassword456",
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid email or password/i);
  });

  it("should fail with empty fields", async () => {
    const result1 = await authController.loginUser("", "password");
    expect(result1.success).toBe(false);
    expect(result1.message).toMatch(/required/i);

    const result2 = await authController.loginUser("test@example.com", "");
    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/required/i);
  });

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
    expect(result1.data.token).not.toBe(result2.data.token); // Different tokens
  });
});

describe("authController.getAllUsers - Integration Tests", () => {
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
    expect(result.total).toBe("3");
  });

  it("should return empty list if no users", async () => {
    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data.length).toBe(0);
    expect(result.total).toBe("0");
  });

  it("should include hashed passwords for users", async () => {
    await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "Pass123",
    });

    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data[0].password).toBeTruthy();
    expect(result.data[0].password).toMatch(/^\$2[aby]\$/); // bcrypt format
  });
});