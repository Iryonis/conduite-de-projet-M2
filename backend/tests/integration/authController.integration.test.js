// tests/integration/authController.integration.test.js
process.env.JWT_SECRET = "test-secret-key";
process.env.NODE_ENV = "test";

import {
  describe,
  it,
  expect,
  beforeEach,
  beforeAll,
  afterAll,
} from "vitest";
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

describe("authController.registerUser - Tests d'intégration", () => {
  it("devrait créer un nouvel utilisateur avec hash du mot de passe", async () => {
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

    // Vérifier que le mot de passe est hashé dans la BD
    const userInDb = await User.findById(result.data.user._id);
    expect(userInDb.password).not.toBe("SecurePass123");
    expect(userInDb.password).toMatch(/^\$2[aby]\$/); // Format bcrypt
  });

  it("devrait empêcher la création de comptes avec le même email", async () => {
    const userData = {
      name: "User One",
      email: "duplicate@example.com",
      password: "Pass123",
    };

    // Première création
    const result1 = await authController.registerUser(userData);
    expect(result1.success).toBe(true);

    // Tentative de duplication
    const result2 = await authController.registerUser({
      name: "User Two",
      email: "duplicate@example.com",
      password: "DifferentPass456",
    });

    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/existe déjà/i);

    // Vérifier qu'un seul utilisateur existe
    const count = await User.countDocuments({ email: "duplicate@example.com" });
    expect(count).toBe(1);
  });

  it("devrait générer un token JWT valide", async () => {
    const result = await authController.registerUser({
      name: "Token User",
      email: "token@example.com",
      password: "Pass123",
    });

    expect(result.success).toBe(true);
    const token = result.data.token;

    // Vérifier que le token est valide
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.id).toBe(result.data.user._id);
  });

  it("devrait échouer avec des données invalides", async () => {
    const result = await authController.registerUser({
      name: "Test",
      // email manquant
      password: "Pass123",
    });

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/champs requis/i);
  });
});

describe("authController.loginUser - Tests d'intégration", () => {
  beforeEach(async () => {
    // Créer un utilisateur test avant chaque test
    await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "CorrectPassword123",
    });
  });

  it("devrait connecter avec des identifiants corrects", async () => {
    const result = await authController.loginUser(
      "test@example.com",
      "CorrectPassword123"
    );

    expect(result.success).toBe(true);
    expect(result.data.user.email).toBe("test@example.com");
    expect(result.data.user).not.toHaveProperty("password");
    expect(result.data.token).toBeTruthy();

    // Vérifier le token
    const decoded = jwt.verify(result.data.token, process.env.JWT_SECRET);
    expect(decoded.id).toBe(result.data.user._id);
  });

  it("devrait échouer avec un email inexistant", async () => {
    const result = await authController.loginUser(
      "nonexistent@example.com",
      "AnyPassword123"
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/incorrect/i);
  });

  it("devrait échouer avec un mot de passe incorrect", async () => {
    const result = await authController.loginUser(
      "test@example.com",
      "WrongPassword456"
    );

    expect(result.success).toBe(false);
    expect(result.message).toMatch(/incorrect/i);
  });

  it("devrait échouer avec des champs vides", async () => {
    const result1 = await authController.loginUser("", "password");
    expect(result1.success).toBe(false);
    expect(result1.message).toMatch(/requis/i);

    const result2 = await authController.loginUser("test@example.com", "");
    expect(result2.success).toBe(false);
    expect(result2.message).toMatch(/requis/i);
  });

  it("devrait permettre plusieurs connexions successives", async () => {
    const result1 = await authController.loginUser(
      "test@example.com",
      "CorrectPassword123"
    );
    const result2 = await authController.loginUser(
      "test@example.com",
      "CorrectPassword123"
    );

    expect(result1.success).toBe(true);
    expect(result2.success).toBe(true);
    expect(result1.data.token).not.toBe(result2.data.token); // Tokens différents
  });
});

describe("authController.getAllUsers - Tests d'intégration", () => {
  it("devrait retourner tous les utilisateurs", async () => {
    // Créer plusieurs utilisateurs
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

  it("devrait retourner une liste vide si aucun utilisateur", async () => {
    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data.length).toBe(0);
    expect(result.total).toBe("0");
  });

  it("devrait inclure les mots de passe hashés des utilisateurs", async () => {
    await authController.registerUser({
      name: "Test User",
      email: "test@example.com",
      password: "Pass123",
    });

    const result = await authController.getAllUsers();

    expect(result.success).toBe(true);
    expect(result.data[0].password).toBeTruthy();
    expect(result.data[0].password).toMatch(/^\$2[aby]\$/); // Format bcrypt
  });
});