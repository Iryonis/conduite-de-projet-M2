/**
 * User Model
 *
 * Mongoose schema for user authentication and profile management.
 *
 * Features:
 * - Email-based authentication with unique constraint
 * - Automatic password hashing before save using bcrypt
 * - References to owned/member projects
 * - Password hashing with 10 salt rounds
 */

import { Schema, model } from "mongoose";
import bcrypt from "bcrypt";

// User schema definition
const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  projects: {
    type: [{ type: Schema.Types.ObjectId, ref: "Project" }],
    default: [],
  },
});

/**
 * Pre-save hook to hash password
 *
 * Automatically hashes the password using bcrypt before saving to database.
 * Only hashes if the password field has been modified to avoid double-hashing.
 * Uses 10 salt rounds for security.
 */
userSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

export default model("User", userSchema);
