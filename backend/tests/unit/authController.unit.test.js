/**
 * File Path: tests/unit/authController.unit.test.js
 *
 * Unit Tests for Authentication Controller
 *
 * These tests verify the authentication logic in isolation using mocks.
 * They do not connect to a real database and test only the business logic.
 *
 * Test Coverage:
 * - User registration with validation
 * - User login with credential verification
 * - Get all users functionality
 * - Error handling for various scenarios
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock User model
vi.mock("../../src/models/userModel.js", () => {
  return {
    default: {
      create: vi.fn(),
      findOne: vi.fn(),
      countDocuments: vi.fn(),
      find: vi.fn(),
      syncIndexes: vi.fn().mockResolvedValue(),
    },
  };
});

// Mock bcrypt for password hashing
vi.mock("bcrypt", () => ({
  default: {
    compare: vi.fn(),
    hash: vi.fn(),
  },
}));

// Mock jsonwebtoken for JWT generation
vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn(),
    verify: vi.fn(),
  },
}));

import User from "../../src/models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import * as authController from "../../src/controllers/authController.js";

beforeEach(() => {
  // Clear all mock call history before each test
  vi.clearAllMocks();
});

describe("authController.registerUser - Unit Tests", () => {
  it("should create user successfully", async () => {
    const mockUser = {
      _id: "user123",
      name: "Test User",
      email: "test@example.com",
      password: "hashedPassword",
    };

    // Setup mocks
    User.findOne.mockResolvedValue(null); // No existing user
    User.create.mockResolvedValue(mockUser);
    jwt.sign.mockReturnValue("jwt-token-123");

    const result = await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    // Verify success response
    expect(result.success).toBe(true);
    expect(result.data.user).toHaveProperty("_id", "user123");
    expect(result.data.user).toHaveProperty("name", "Test User");
    expect(result.data.user).toHaveProperty("email", "test@example.com");
    expect(result.data.user).not.toHaveProperty("password"); // Password excluded
    expect(result.data.token).toBe("jwt-token-123");

    // Verify correct function calls
    expect(User.findOne).toHaveBeenCalledWith({ email: "test@example.com" });
    expect(User.create).toHaveBeenCalled();
  });

  it("should fail if email already exists", async () => {
    // Mock existing user
    User.findOne.mockResolvedValue({ email: "test@example.com" });

    const result = await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    // Verify error response
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/already exists/i);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("should fail if required fields are missing", async () => {
    const result = await authController.registerUser({
      name: "Test User",
      // email missing
      password: "password123",
    });

    // Verify validation error
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/required fields/i);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("should handle database errors", async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockRejectedValue(new Error("Database error"));

    const result = await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    // Verify error is handled gracefully
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Registration error/i);
  });
});

describe("authController.loginUser - Unit Tests", () => {
  it("should login user with valid credentials", async () => {
    const mockUser = {
      _id: "user123",
      name: "Test User",
      email: "test@example.com",
      password: "hashedPassword",
    };

    // Setup mocks for successful login
    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(mockUser),
    });
    bcrypt.compare.mockResolvedValue(true); // Password matches
    jwt.sign.mockReturnValue("jwt-token-456");

    const result = await authController.loginUser(
      "test@example.com",
      "password123",
    );

    // Verify successful login
    expect(result.success).toBe(true);
    expect(result.data.user).toHaveProperty("_id", "user123");
    expect(result.data.user).not.toHaveProperty("password"); // Password excluded
    expect(result.data.token).toBe("jwt-token-456");

    // Verify password was compared
    expect(bcrypt.compare).toHaveBeenCalledWith(
      "password123",
      "hashedPassword",
    );
  });

  it("should fail if email does not exist", async () => {
    // Mock user not found
    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });

    const result = await authController.loginUser(
      "nonexistent@example.com",
      "password123",
    );

    // Verify error response (generic message for security)
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid email or password/i);
    expect(bcrypt.compare).not.toHaveBeenCalled();
  });

  it("should fail if password is incorrect", async () => {
    const mockUser = {
      _id: "user123",
      email: "test@example.com",
      password: "hashedPassword",
    };

    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(mockUser),
    });
    bcrypt.compare.mockResolvedValue(false); // Password does not match

    const result = await authController.loginUser(
      "test@example.com",
      "wrongpassword",
    );

    // Verify error response (generic message for security)
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Invalid email or password/i);
    expect(jwt.sign).not.toHaveBeenCalled();
  });

  it("should fail if email or password is missing", async () => {
    // Test missing email
    const result1 = await authController.loginUser("", "password123");
    expect(result1.success).toBe(false);
    expect(result1.message).toMatch(/required/i);

    // Test missing password
    const result2 = await authController.loginUser("test@example.com", "");
    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/required/i);
  });

  it("should handle database errors", async () => {
    // Mock database error
    User.findOne.mockReturnValue({
      select: vi.fn().mockRejectedValue(new Error("Database error")),
    });

    const result = await authController.loginUser(
      "test@example.com",
      "password123",
    );

    // Verify error is handled gracefully
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Login error/i);
  });
});

describe("authController.getAllUsers - Unit Tests", () => {
  it("should return all users", async () => {
    const mockUsers = [
      { _id: "1", name: "User 1", email: "user1@example.com" },
      { _id: "2", name: "User 2", email: "user2@example.com" },
    ];

    // Setup mocks
    User.countDocuments.mockResolvedValue(2);
    User.find.mockReturnValue({
      limit: vi.fn().mockResolvedValue(mockUsers),
    });

    const result = await authController.getAllUsers();

    // Verify response
    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockUsers);
    expect(result.total).toBe("2");
  });

  it("should handle case with no users", async () => {
    // Setup mocks for empty database
    User.countDocuments.mockResolvedValue(0);
    User.find.mockReturnValue({
      limit: vi.fn().mockResolvedValue([]),
    });

    const result = await authController.getAllUsers();

    // Verify empty response
    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
    expect(result.total).toBe("0");
  });

  it("should handle errors", async () => {
    // Mock database error
    User.countDocuments.mockImplementation(() =>
      Promise.reject(new Error("Database error")),
    );

    const result = await authController.getAllUsers();

    // Verify error is handled
    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Users not found/i);
  });
});
