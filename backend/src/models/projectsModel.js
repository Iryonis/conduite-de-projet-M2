import { Schema, model } from "mongoose";

// Setup schema
const projectSchema = new Schema({
  name: { type: String },
  describe: { type: String },
});

export default model("Project", projectSchema);
