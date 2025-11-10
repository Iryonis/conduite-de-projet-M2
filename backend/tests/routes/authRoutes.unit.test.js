import { describe, it, expect, vi, beforeEach } from "vitest";
import supertest from "supertest";
import express from "express";

// Mock the controller module BEFORE importing the routes so the router picks up the mocked functions
vi.mock("../../src/controllers/authController.js", () => {
  return {
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    getAllUsers: vi.fn(),
  };
});

describe("Auth routes (integration with mocked controllers)", () => {
  let request;
  let mockedControllers;

  beforeEach(async () => {
    // get the mocked controller module and the router AFTER mocking
    mockedControllers = await import("../../src/controllers/authController.js");
    const routesModule = await import("../../src/routes/index.js");

    const app = express();
    app.use(express.json());
    app.use("/api", routesModule.default);

    request = supertest(app);
    // reset mocks
    vi.resetAllMocks();
  });

  it("POST /api/users/register -> 201 when registerUser succeeds", async () => {
    mockedControllers.registerUser.mockResolvedValue({
      success: true,
      message: "User created",
    });

    const res = await request
      .post("/api/users/register")
      .send({ email: "t@e.com", password: "pwd" });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("success", true);
    expect(res.body).toHaveProperty("message", "User created");
    expect(mockedControllers.registerUser).toHaveBeenCalled();
  });

  it("POST /api/users/register -> 400 when registerUser fails", async () => {
    mockedControllers.registerUser.mockResolvedValue({
      success: false,
      message: "Error registering",
    });

    const res = await request.post("/api/users/register").send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("success", false);
    expect(mockedControllers.registerUser).toHaveBeenCalled();
  });

  it("POST /api/users/login -> 200 when loginUser succeeds", async () => {
    mockedControllers.loginUser.mockResolvedValue({
      success: true,
      token: "jwt",
    });

    const res = await request
      .post("/api/users/login")
      .send({ email: "t@e.com", password: "pwd" });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("success", true);
    expect(res.body).toHaveProperty("token", "jwt");
    expect(mockedControllers.loginUser).toHaveBeenCalled();
  });

  it("POST /api/users/login -> 401 when loginUser fails", async () => {
    mockedControllers.loginUser.mockResolvedValue({
      success: false,
      message: "Invalid credentials",
    });

    const res = await request
      .post("/api/users/login")
      .send({ email: "no@one", password: "bad" });

    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("success", false);
    expect(mockedControllers.loginUser).toHaveBeenCalled();
  });
});
