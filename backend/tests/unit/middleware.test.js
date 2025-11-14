// tests/unit/middleware.test.js
// IMPORTANT: Définir JWT_SECRET AVANT tout import
process.env.JWT_SECRET = "test-secret-key";

import { describe, it, expect, vi, beforeEach } from "vitest";
import jwt from "jsonwebtoken";
import { requireAuth } from "../../src/middleware/requireAuth.js";

describe("requireAuth middleware", () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {},
    };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    next = vi.fn();
  });

  it("devrait permettre l'accès avec un token valide", () => {
    const token = jwt.sign({ id: "user123" }, process.env.JWT_SECRET);
    req.headers["authorization"] = token;

    requireAuth(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toBeDefined();
    expect(req.user.id).toBe("user123");
  });

  it("devrait rejeter la requête sans token", () => {
    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "No token provided",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("devrait rejeter un token invalide", () => {
    req.headers["authorization"] = "invalid-token";

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Invalid token",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("devrait rejeter un token expiré", () => {
    const token = jwt.sign({ id: "user123" }, process.env.JWT_SECRET, {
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

  it("devrait rejeter un token avec une mauvaise signature", () => {
    const token = jwt.sign({ id: "user123" }, "wrong-secret");
    req.headers["authorization"] = token;

    requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});