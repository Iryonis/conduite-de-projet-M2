/**
 * Task Model
 *
 * Mongoose schema for task management within issues.
 *
 * Features:
 * - Tasks belong to issues and projects
 * - Status workflow (todo → in_progress → done)
 * - Priority levels (low, medium, high, critical)
 * - Assignment to team members
 * - Due date tracking
 * - Denormalized project reference for easier queries
 * - Multiple indexes for query optimization
 */

import { Schema, model } from "mongoose";

// Task schema definition
const taskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: false, trim: true },

    // Status
    status: {
      type: String,
      enum: ["todo", "in_progress", "done"],
      default: "todo",
    },

    // Relationships
    issue: { type: Schema.Types.ObjectId, ref: "Issue", required: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true }, // Denormalized for easier access
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", required: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },

    // Optional metadata
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    dueDate: { type: Date, required: false },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  },
);

// Indexes to optimize query performance
taskSchema.index({ issue: 1 });
taskSchema.index({ project: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ createdBy: 1 });
taskSchema.index({ status: 1 });

export default model("Task", taskSchema);
