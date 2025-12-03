/**
 * Issue Model
 *
 * Mongoose schema for project issues/bugs tracking.
 *
 * Features:
 * - Auto-incrementing issue number per project
 * - Status workflow (todo → in_progress → done)
 * - Priority levels (low, medium, high, critical)
 * - Assignment to team members
 * - Labels/tags support
 * - Closing date tracking
 * - Composite unique index on project + issueNumber
 * - Indexes on frequently queried fields
 */

import { Schema, model } from "mongoose";

// Issue schema definition
const issueSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: false, trim: true },

    // Issue number (unique within project context)
    issueNumber: { type: Number, required: true },

    // Status
    status: {
      type: String,
      enum: ["todo", "in_progress", "done"],
      default: "todo",
    },

    // Relationships
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", required: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },

    // Optional metadata
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    labels: [{ type: String, trim: true }],

    // Closing date
    closedAt: { type: Date, required: false },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  },
);

// Composite index to ensure issue number uniqueness per project
issueSchema.index({ project: 1, issueNumber: 1 }, { unique: true });

// Indexes to optimize query performance
issueSchema.index({ project: 1, status: 1 });
issueSchema.index({ assignedTo: 1 });
issueSchema.index({ createdBy: 1 });

export default model("Issue", issueSchema);
