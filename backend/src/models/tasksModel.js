import { Schema, model } from "mongoose";

// Setup schema
const taskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: false, trim: true },

    // Statut
    status: {
      type: String,
      enum: ["todo", "in_progress", "done"],
      default: "todo",
    },

    // Relations
    issue: { type: Schema.Types.ObjectId, ref: "Issue", required: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true }, // Denormalized for easier access
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", required: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },

    // Métadonnées optionnelles
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    dueDate: { type: Date, required: false },
  },
  {
    timestamps: true, // Ajoute createdAt et updatedAt automatiquement
  },
);

// Index pour faciliter les recherches
taskSchema.index({ issue: 1 });
taskSchema.index({ project: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ createdBy: 1 });
taskSchema.index({ status: 1 });

export default model("Task", taskSchema);
