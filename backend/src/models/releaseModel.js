import { Schema, model } from "mongoose";

// Setup schema
const releaseSchema = new Schema(
  {
    version: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: false, trim: true },
    url: { type: String, required: false, trim: true },

    // Relation vers le projet
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },

    // Créateur de la release
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: true, // Ajoute createdAt et updatedAt automatiquement
  },
);

// Index pour faciliter les recherches
releaseSchema.index({ project: 1 });
releaseSchema.index({ version: 1, project: 1 }, { unique: true }); // Version unique par projet
releaseSchema.index({ createdBy: 1 });

export default model("Release", releaseSchema);
