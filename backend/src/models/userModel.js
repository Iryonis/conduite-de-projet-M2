import { Schema, model } from "mongoose";
import bcrypt from "bcrypt";
import { randomUUID } from "crypto";

// Setup schema
const userSchema = new Schema({
  id: { type: String, unique: true, default: () => randomUUID() },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  projects: {
    type: [{ type: Schema.Types.ObjectId, ref: "Project" }],
    default: [],
  },
});

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

export default model("User", userSchema);
