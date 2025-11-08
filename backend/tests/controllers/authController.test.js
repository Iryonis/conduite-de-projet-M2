// Integration tests for authController

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  beforeAll,
  afterAll,
} from "vitest";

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

beforeEach(() => {
  vi.clearAllMocks();
});

/** Test that a mail can't be used for two accounts */
describe("authController.registerUser - intégration", () => {
  it("refuse un email déjà utilisé", async () => {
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
