import User from '../models/userModel.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Get all users ( for debug ) 
export async function getAllUsers() {
    let total = await User.countDocuments({});
    let limit = parseInt(total);

    try {
        const users = await User.find().limit(limit);
        return {
            success: true,
            data: users,
            total: total.toString(),
        }
    } catch (err) {
        return { success: false, message: "Users not found " + err };
    }
}


// register 
export async function registerUser(body) {
    try {
        const user = await User.create(body);
        return { success: true, data: user };
    } catch (err) {
        return { success: false, message: "Error registering user: " + err };
    }
}

// login
export async function loginUser(email, password) {
    try {
        const user = await User.findOne({ email });
        if (user && await bcrypt.compare(password, user.password)) {
            const token = jwt.sign({ id: user._id }, 'your_jwt_secret', { expiresIn: '1h' });
            return { success: true, data: { user, token } };
        } else {
            return { success: false, message: "Invalid email or password" };
        }
    } catch (err) {
        return { success: false, message: "Error logging in: " + err };
    }
}