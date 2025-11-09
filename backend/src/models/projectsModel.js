import { Schema, model } from 'mongoose';
import { describe } from 'node:test';

// Setup schema
const projectSchema = new Schema({
    name: { type: String },
    describe:  { type: String }
});

export default model('Project', projectSchema);
