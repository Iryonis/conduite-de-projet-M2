/**
 * Project Model
 *
 * Mongoose schema for project management with complete tracking of:
 * - Project metadata (name, description, status, tags)
 * - Ownership and team members
 * - Statistics (issues, tasks counters)
 * - Test status tracking
 * - Documentation links (user, admin, dev)
 * - References to related issues and tasks
 *
 * Features:
 * - Automatic timestamps (createdAt, updatedAt)
 * - Owner-member relationship management
 * - Project lifecycle status tracking
 * - Built-in statistics counters
 */

import { Schema, model } from "mongoose";

// Project schema definition
const projectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: false, trim: true },

    // Project management
    status: {
      type: String,
      enum: ["active", "archived", "in_progress", "completed", "on_hold"],
      default: "active",
    },

    // Relationships
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User" },
        joinedAt: { type: Date, default: Date.now },
      },
    ],

    // Metadata
    tags: [{ type: String, trim: true }],

    // Statistics and counters
    stats: {
      tasksCount: { type: Number, default: 0 },
      closedTasksCount: { type: Number, default: 0 },
      issuesCount: { type: Number, default: 0 },
      closedIssuesCount: { type: Number, default: 0 },
    },

    // Test management
    test: { type: Boolean, default: false },

    // Documentation - arrays of URLs
    documentation: {
      user: [{ type: String, trim: true }],
      admin: [{ type: String, trim: true }],
      dev: [{ type: String, trim: true }],
    },

    // References to issues and tasks collections
    issues: [{ type: Schema.Types.ObjectId, ref: "Issue" }],
    tasks: [{ type: Schema.Types.ObjectId, ref: "Task" }],
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  },
);

export default model("Project", projectSchema);
