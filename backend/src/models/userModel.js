import { Schema, model } from 'mongoose';
import bcrypt from 'bcrypt';
import { describe } from 'node:test';

// Setup schema
const userSchema = new Schema({
    name: { type: String },
    email:  { type: String },
    password: { type: String }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (this.isModified('password')) {
        this.password = await bcrypt.hash(this.password, 10);
    }
    next();
});

export default model('User', userSchema);
