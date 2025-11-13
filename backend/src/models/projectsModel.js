import { Schema, model } from "mongoose";
import { randomUUID } from "crypto";

// Setup schema
const projectSchema = new Schema(
  {
    id: { type: String, unique: true, default: () => randomUUID() },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },

    // Gestion de projet
    status: {
      type: String,
      enum: ["active", "archived", "in_progress", "completed", "on_hold"],
      default: "active",
    },

    // Relations
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    members: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User" },
        joinedAt: { type: Date, default: Date.now },
      },
    ],

    // Métadonnées
    tags: [{ type: String, trim: true }],

    // Statistiques et compteurs
    stats: {
      tasksCount: { type: Number, default: 0 },
      completedTasksCount: { type: Number, default: 0 },
      issuesCount: { type: Number, default: 0 },
      openIssuesCount: { type: Number, default: 0 },
      closedIssuesCount: { type: Number, default: 0 },
    },

    // Références vers les collections issues et tasks (à créer plus tard)
    issues: [{ type: Schema.Types.ObjectId, ref: "Issue" }],
    tasks: [{ type: Schema.Types.ObjectId, ref: "Task" }],
  },
  {
    timestamps: true, // Ajoute createdAt et updatedAt automatiquement
  },
);

export default model("Project", projectSchema);
