/**
 * File Path: tests/helpers/setupTestDB.js
 * This file provides utility functions to manage an in-memory MongoDB
 * instance for automated tests using mongodb-memory-server and Mongoose.
 * It allows connecting, cleaning, and closing the test database safely.
 */

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod;

/**
 * Connects to an in-memory MongoDB test database.
 * This function starts the MongoMemoryServer and establishes
 * a Mongoose connection to the generated URI.
 */
export async function connectTestDB() {
  try {
    // Create an in-memory MongoDB server
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    
    // Connect Mongoose to the in-memory database
    await mongoose.connect(uri);
    
    console.log("Test database connected");
  } catch (error) {
    console.error("Error connecting to test database:", error);
    throw error;
  }
}

/**
 * Closes the Mongoose connection and stops the in-memory MongoDB server.
 * This should be called after all tests are completed.
 */
export async function closeTestDB() {
  try {
    // Disconnect Mongoose
    await mongoose.disconnect();
    
    // Stop the in-memory MongoDB server
    if (mongod) {
      await mongod.stop();
    }
    
    console.log("Test database disconnected");
  } catch (error) {
    console.error("Error closing test database:", error);
    throw error;
  }
}

/**
 * Clears all collections in the test database.
 * This is useful to ensure test isolation between test cases.
 */
export async function clearTestDB() {
  try {
    const collections = mongoose.connection.collections;
    
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  } catch (error) {
    console.error("Error clearing test database:", error);
    throw error;
  }
}
