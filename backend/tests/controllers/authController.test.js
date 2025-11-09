// Integration tests for authController
process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";
process.env.NODE_ENV = "test";

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  beforeAll,
  afterAll,
} from "vitest";

import jwt from "jsonwebtoken";

import User from "../../src/models/userModel.js";
import { connectTestDB, closeTestDB } from "../setupTestDB.js";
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
  vi.clearAllMocks();
});

/** Test that a mail can't be used for two accounts */
describe("authController.registerUser - integration", () => {
  it("mail already used", async () => {
    // 1re création
    const res1 = await authController.registerUser({
      email: "dup@e.com",
      password: "123",
    });
    expect(res1.success).toBe(true);

    // 2e création avec le même email
    const res2 = await authController.registerUser({
      email: "dup@e.com",
      password: "123",
    });
    expect(res2.success).toBe(false);
    expect(res2.message).toMatch(/Email already registered|duplicate key/i);
  });
});

// Test if login works with an incorrect password
describe("authController.loginUser - integration", () => {
  it("incorrect password", async () => {
    // create a user with a known password (registerUser hashes the password)
    const createRes = await authController.registerUser({
      email: "user-wrongpass@e.com",
      password: "correctPassword123",
    });
    expect(createRes.success).toBe(true);

    // attempt login with incorrect password
    const loginRes = await authController.loginUser(
      "user-wrongpass@e.com",
      "badPassword456",
    );
    expect(loginRes.success).toBe(false);
    expect(loginRes.message).toMatch(/Invalid email or password|mot de passe/i);
  });

  // Test if login works with correct password and returns a valid JWT
  it("retourne un JWT valide lors d'un login réussi", async () => {
    // Create an user
    const createRes = await authController.registerUser({
      email: "user-token@e.com",
      password: "MyStrongPassword123",
    });
    expect(createRes.success).toBe(true);

    // connexion réussie
    const loginRes = await authController.loginUser(
      "user-token@e.com",
      "MyStrongPassword123",
    );
    expect(loginRes.success).toBe(true);

    // récupérer le token depuis la réponse (s'adapte à plusieurs formes)
    const token =
      (loginRes && loginRes.data && loginRes.data.token) ||
      loginRes.token ||
      (loginRes.data && loginRes.data.accessToken) ||
      null;

    expect(typeof token).toBe("string");
    // Verify that the token is valid
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "test-secret");
    expect(decoded).toBeTruthy();
    // Verify that the token contains the correct email
    expect(decoded).toHaveProperty("email", "user-token@e.com");
  });
});
