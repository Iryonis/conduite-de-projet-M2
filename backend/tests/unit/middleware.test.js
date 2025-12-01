/**
 * File Path: tests/unit/middleware.test.js
 *
 * Unit Tests for requireAuth Middleware
 *
 * These tests validate the authentication middleware logic in isolation.
 * They mock the HTTP request/response cycle and verify how the middleware
 * behaves depending on the presence and validity of a JWT token.
 *
 * Test Coverage:
 * - Allows access when a valid token is provided
 * - Rejects requests when no token is provided
 * - Rejects invalid tokens (malformed or not verifiable)
 * - Rejects expired tokens
 * - Rejects tokens signed with the wrong secret
 */

import { JWT_SECRET } from "../../src/config/jwt.js";

import { describe, it, expect, vi, beforeEach } from "vitest";
import jwt from "jsonwebtoken";
import { requireAuth } from "../../src/middleware/requireAuth.js";

describe("requireAuth middleware", () => {
  let req, res, next;

  beforeEach(() => {
    // Fresh mock request/response/next function for each test
    req = {
      headers: {},
    };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    next = vi.fn();
  });

  it("should allow access with a valid token", () => {
    // Generate a valid JWT for testing
    const token = jwt.sign({ id: "user123" }, JWT_SECRET);
    req.headers["authorization"] = token;

    requireAuth(req, res, next);

    // Middleware should call next and attach user to the request
    expect(next).toHaveBeenCalled();
    expect(req.user).toBeDefined();
    expect(req.user.id).toBe("user123");
  });

  it("should reject the request when no token is provided", () => {
    requireAuth(req, res, next);

    // Middleware should respond with 401 and an error message
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "No token provided",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject an invalid token", () => {
    // Malformed / non-verifiable token
    req.headers["authorization"] = "invalid-token";

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Invalid token",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject an expired token", () => {
    // Create a token that is already expired
    const token = jwt.sign({ id: "user123" }, JWT_SECRET, {
      expiresIn: "-1h",
    });
    req.headers["authorization"] = token;

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Invalid token",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("should reject a token signed with the wrong secret", () => {
    // Token signed with a different secret key
    const token = jwt.sign({ id: "user123" }, "wrong-secret");
    req.headers["authorization"] = token;

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
