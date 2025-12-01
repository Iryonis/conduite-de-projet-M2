/**
 * MongoDB Database Configuration
 *
 * This module handles the connection to MongoDB using Mongoose ODM.
 * It reads connection parameters from environment variables and establishes
 * a connection to the MongoDB database.
 *
 * Environment variables required:
 * - MONGO_URI: MongoDB connection URI (e.g., mongodb://localhost:27017)
 * - DB_NAME: Name of the database to connect to
 */

import { connect, disconnect } from "mongoose";
import { config } from "dotenv";

config();

/**
 * Establishes connection to MongoDB database
 *
 * This function attempts to connect to MongoDB using the URI and database name
 * from environment variables. If connection fails, it logs the error and exits
 * the process with error code 1.
 *
 * @async
 * @throws {Error} If connection to MongoDB fails
 */
async function connectDB() {
  try {
    console.log("Opening MongoDB connection...");
    const conn = await connect(
      process.env.MONGO_URI + "/" + process.env.DB_NAME,
    );
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    disconnect();
    console.error("MongoDB connection error:", err);
    process.exit(1);
  }
}

export default connectDB;
