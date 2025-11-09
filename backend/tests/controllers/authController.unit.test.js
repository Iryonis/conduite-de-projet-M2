// Unit tests for authController

import { describe, it, expect, vi, beforeEach } from "vitest";

// mock du modèle User (chemin relatif vers backend/src/models/userModel.js)
vi.mock("../../../backend/src/models/userModel.js", () => {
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

// mock bcrypt et jsonwebtoken
vi.mock("bcrypt", () => ({
  default: {
    compare: vi.fn(),
  },
}));

vi.mock("jsonwebtoken", () => ({
  default: {
    sign: vi.fn(),
  },
}));

import User from "../../src/models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import * as authController from "../../src/controllers/authController.js";

beforeEach(() => {
  vi.clearAllMocks();
});

/** Test if registerUser works correctly */
describe("authController.registerUser", () => {
  it("return success true when creation succeeds", async () => {
    const mockUser = { _id: "1", email: "t@e.com" };
    User.create.mockResolvedValue(mockUser);

    const res = await authController.registerUser({ email: "t@e.com" });

    expect(res.success).toBe(true);
    expect(res.data).toBe(mockUser);
    expect(User.create).toHaveBeenCalledWith({ email: "t@e.com" });
  });

  it("return success false when an error occurs", async () => {
    User.create.mockRejectedValue(new Error("fail"));
    const res = await authController.registerUser({});

    expect(res.success).toBe(false);
    expect(res.message).toMatch(/Error registering user/);
  });
});

/** Test if loginUser works correctly */
describe("authController.loginUser", () => {
  it("return token when credentials are valid", async () => {
    const mockUser = { _id: "1", email: "t@e.com", password: "hashed" };
    User.findOne.mockResolvedValue(mockUser);
    bcrypt.compare.mockResolvedValue(true);
    jwt.sign.mockReturnValue("jwt-token-123");

    const res = await authController.loginUser("t@e.com", "password");

    expect(res.success).toBe(true);
    expect(res.data.token).toBe("jwt-token-123");
    expect(User.findOne).toHaveBeenCalledWith({ email: "t@e.com" });
    expect(bcrypt.compare).toHaveBeenCalled();
  });

  it("return false when user is not found or password is invalid", async () => {
    User.findOne.mockResolvedValue(null);
    const res = await authController.loginUser("no@one", "pwd");

    expect(res.success).toBe(false);
    expect(res.message).toMatch(/Invalid email or password/);
  });
});
