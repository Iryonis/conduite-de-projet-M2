import { Schema, model } from "mongoose";

// Setup schema
const issueSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: false, trim: true },

    // Numéro d'issue (unique dans le contexte d'un projet)
    issueNumber: { type: Number, required: true },

    // Statut
    status: {
      type: String,
      enum: ["open", "closed", "in_progress", "resolved", "wont_fix"],
      default: "open",
    },

    // Relations
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", required: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },

    // Métadonnées optionnelles
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    labels: [{ type: String, trim: true }],

    // Date de fermeture
    closedAt: { type: Date, required: false },
  },
  {
    timestamps: true, // Ajoute createdAt et updatedAt automatiquement
  },
);

// Index composé pour garantir l'unicité du numéro d'issue par projet
issueSchema.index({ project: 1, issueNumber: 1 }, { unique: true });

// Index pour faciliter les recherches
issueSchema.index({ project: 1, status: 1 });
issueSchema.index({ assignedTo: 1 });
issueSchema.index({ createdBy: 1 });

export default model("Issue", issueSchema);
