import { Schema, model } from "mongoose";
import { randomUUID } from "crypto";

// Setup schema
const projectSchema = new Schema({
  id: { type: String, unique: true, default: () => randomUUID() },
  name: { type: String, required: true },
  describe: { type: String, required: true },
});

export default model("Project", projectSchema);
