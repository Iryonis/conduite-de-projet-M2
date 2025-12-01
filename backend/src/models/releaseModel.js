/**
 * Release Model
 *
 * Mongoose schema for project release/version management.
 *
 * Features:
 * - Version tracking with unique constraint per project
 * - Release notes and documentation URL
 * - Automatic timestamps (createdAt, updatedAt)
 * - Indexes for efficient querying
 * - Composite unique index on version + project
 */

import { Schema, model } from "mongoose";

// Release schema definition
const releaseSchema = new Schema(
  {
    version: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: false, trim: true },
    url: { type: String, required: false, trim: true },

    // Relationship to project
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },

    // Release creator
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  },
);

// Indexes to optimize query performance
releaseSchema.index({ project: 1 });
releaseSchema.index({ version: 1, project: 1 }, { unique: true }); // Version unique per project
releaseSchema.index({ createdBy: 1 });

export default model("Release", releaseSchema);
