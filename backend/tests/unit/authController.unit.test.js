// tests/unit/authController.unit.test.js
// IMPORTANT: Définir JWT_SECRET AVANT tout import
process.env.JWT_SECRET = "test-secret-key";

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock du modèle User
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

// Mock bcrypt
vi.mock("bcrypt", () => ({
  default: {
    compare: vi.fn(),
    hash: vi.fn(),
  },
}));

// Mock jsonwebtoken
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
  vi.clearAllMocks();
});

describe("authController.registerUser - Tests unitaires", () => {
  it("devrait créer un utilisateur avec succès", async () => {
    const mockUser = {
      _id: "user123",
      name: "Test User",
      email: "test@example.com",
      password: "hashedPassword",
    };

    User.findOne.mockResolvedValue(null); // Pas d'utilisateur existant
    User.create.mockResolvedValue(mockUser);
    jwt.sign.mockReturnValue("jwt-token-123");

    const result = await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    expect(result.success).toBe(true);
    expect(result.data.user).toHaveProperty("_id", "user123");
    expect(result.data.user).toHaveProperty("name", "Test User");
    expect(result.data.user).toHaveProperty("email", "test@example.com");
    expect(result.data.user).not.toHaveProperty("password");
    expect(result.data.token).toBe("jwt-token-123");
    expect(User.findOne).toHaveBeenCalledWith({ email: "test@example.com" });
    expect(User.create).toHaveBeenCalled();
  });

  it("devrait échouer si l'email existe déjà", async () => {
    User.findOne.mockResolvedValue({ email: "test@example.com" });

    const result = await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/existe déjà/i);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("devrait échouer si les champs requis sont manquants", async () => {
    const result = await authController.registerUser({
      name: "Test User",
      // email manquant
      password: "password123",
    });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/champs requis/i);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("devrait gérer les erreurs de base de données", async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockRejectedValue(new Error("Database error"));

    const result = await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Erreur lors de l'inscription/i);
  });
});

describe("authController.loginUser - Tests unitaires", () => {
  it("devrait connecter un utilisateur avec des identifiants valides", async () => {
    const mockUser = {
      _id: "user123",
      name: "Test User",
      email: "test@example.com",
      password: "hashedPassword",
    };

    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(mockUser),
    });
    bcrypt.compare.mockResolvedValue(true);
    jwt.sign.mockReturnValue("jwt-token-456");

    const result = await authController.loginUser(
      "test@example.com",
      "password123"
    );

    expect(result.success).toBe(true);
    expect(result.data.user).toHaveProperty("_id", "user123");
    expect(result.data.user).not.toHaveProperty("password");
    expect(result.data.token).toBe("jwt-token-456");
    expect(bcrypt.compare).toHaveBeenCalledWith("password123", "hashedPassword");
  });

  it("devrait échouer si l'email n'existe pas", async () => {
    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });

    const result = await authController.loginUser(
      "nonexistent@example.com",
      "password123"
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/incorrect/i);
    expect(bcrypt.compare).not.toHaveBeenCalled();
  });

  it("devrait échouer si le mot de passe est incorrect", async () => {
    const mockUser = {
      _id: "user123",
      email: "test@example.com",
      password: "hashedPassword",
    };

    User.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(mockUser),
    });
    bcrypt.compare.mockResolvedValue(false);

    const result = await authController.loginUser(
      "test@example.com",
      "wrongpassword"
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/incorrect/i);
    expect(jwt.sign).not.toHaveBeenCalled();
  });

  it("devrait échouer si email ou password manquant", async () => {
    const result1 = await authController.loginUser("", "password123");
    expect(result1.success).toBe(false);
    expect(result1.message).toMatch(/requis/i);

    const result2 = await authController.loginUser("test@example.com", "");
    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/requis/i);
  });

  it("devrait gérer les erreurs de base de données", async () => {
    User.findOne.mockReturnValue({
      select: vi.fn().mockRejectedValue(new Error("Database error")),
    });

    const result = await authController.loginUser(
      "test@example.com",
      "password123"
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Erreur lors de la connexion/i);
  });
});

describe("authController.getAllUsers - Tests unitaires", () => {
  it("devrait retourner tous les utilisateurs", async () => {
    const mockUsers = [
      { _id: "1", name: "User 1", email: "user1@example.com" },
      { _id: "2", name: "User 2", email: "user2@example.com" },
    ];

    User.countDocuments.mockResolvedValue(2);
    User.find.mockReturnValue({
      limit: vi.fn().mockResolvedValue(mockUsers),
    });

    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockUsers);
    expect(result.total).toBe("2");
  });

  it("devrait gérer le cas où il n'y a pas d'utilisateurs", async () => {
    User.countDocuments.mockResolvedValue(0);
    User.find.mockReturnValue({
      limit: vi.fn().mockResolvedValue([]),
    });

    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
    expect(result.total).toBe("0");
  });

  it("devrait gérer les erreurs", async () => {
    User.countDocuments.mockRejectedValue(new Error("Database error"));

    const result = await authController.getAllUsers();

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/Users not found/i);
  });
});