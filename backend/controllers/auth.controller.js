import User from '../models/user.model.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET;

//registr to user

export const userRegister =  async (req, res) =>{
    const { name, email, password, role } = req.body;
    try {
        const existingUser = await User.findOne({ email });
        if(existingUser){
            return res.status(400).json({
                message: "User already exists",
                success: false
            });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword,
            role
        });
        const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

        res.cookie('token', token, {
            httpOnly: true,
            secure: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 1 * 24 * 60 * 60 * 1000 // 1 day
        });

        const { password: pwd, ...userData } = newUser.toObject();
        const userWithoutPassword = userData;

     
        return res.status(201).json({
            message: "User registered successfully",
            success: true,
            user: userWithoutPassword,
            token: token
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        }); 
    }
}

//login to user

export const userLogin = async (req, res) =>{
    const { email, password, role } = req.body;
    try {
        const user = await User.findOne({ email });
        if(!user){
            return res.status(400).json({
                message: "User does not exist",
                success: false
            });
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if(!isPasswordValid){
            return res.status(400).json({
                message: "Invalid password",
                success: false
            });
        }
        if(user.role !== role){
            return res.status(400).json({
                message: `User is not registered as ${role}`,
                success: false
            });
        }

        // Update lastLogin
        await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.cookie('token', token, {
            httpOnly: true,
            secure: true,   
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 1 * 24 * 60 * 60 * 1000 // 1 day
        });

        const { password: pwd, ...userData } = user.toObject();
        const userWithoutPassword = userData;

        return res.status(200).json({
            message: "User logged in successfully",
            success: true,
            user: userWithoutPassword,
            token: token
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        }); 
    }
}

//logout to user

export const userLogout = (req,res) =>{
    res.clearCookie('token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/'
    });
    return res.status(200).json({
        message: "User logged out successfully",
        success: true
    });
}

// Get current user
export const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        return res.status(200).json({
            success: true,
            user: user
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

// Get all users (Admin only)
export const getAllUsers = async (req, res) => {
    try {
        // Check if the current user is admin
        const currentUser = await User.findById(req.user.id);
        if (!currentUser || currentUser.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied. Only admins can view all users.",
                success: false
            });
        }

        const users = await User.find({}).select('-password').sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            users: users
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

// Create new user (Admin only)
export const createUser = async (req, res) => {
    try {
        // Check if the current user is admin
        const currentUser = await User.findById(req.user.id);
        if (!currentUser || currentUser.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied. Only admins can create users.",
                success: false
            });
        }

        const { name, email, password, role } = req.body;

        // Validate required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email, and password are required",
                success: false
            });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                message: "User with this email already exists",
                success: false
            });
        }

        // Hash password and create user
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword,
            role: role || 'member'
        });

        const { password: pwd, ...userData } = newUser.toObject();
        
        return res.status(201).json({
            message: "User created successfully",
            success: true,
            user: userData
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

// Update user (Admin only)
export const updateUser = async (req, res) => {
    try {
        // Check if the current user is admin
        const currentUser = await User.findById(req.user.id);
        if (!currentUser || currentUser.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied. Only admins can update users.",
                success: false
            });
        }

        const { userId } = req.params;
        const { name, email, role } = req.body;

        // Check if user exists
        const userToUpdate = await User.findById(userId);
        if (!userToUpdate) {
            return res.status(404).json({
                message: "User not found",
                success: false
            });
        }

        // Check if email is already taken by another user
        if (email && email !== userToUpdate.email) {
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({
                    message: "Email is already in use by another user",
                    success: false
                });
            }
        }

        // Update user
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { 
                ...(name && { name }),
                ...(email && { email }),
                ...(role && { role })
            },
            { new: true }
        ).select('-password');

        return res.status(200).json({
            message: "User updated successfully",
            success: true,
            user: updatedUser
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

// Delete user (Admin only)
export const deleteUser = async (req, res) => {
    try {
        // Check if the current user is admin
        const currentUser = await User.findById(req.user.id);
        if (!currentUser || currentUser.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied. Only admins can delete users.",
                success: false
            });
        }

        const { userId } = req.params;

        // Prevent admin from deleting themselves
        if (userId === req.user.id) {
            return res.status(400).json({
                message: "You cannot delete your own account",
                success: false
            });
        }

        // Check if user exists
        const userToDelete = await User.findById(userId);
        if (!userToDelete) {
            return res.status(404).json({
                message: "User not found",
                success: false
            });
        }

        await User.findByIdAndDelete(userId);

        return res.status(200).json({
            message: "User deleted successfully",
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

// Toggle user status (Admin only)
export const toggleUserStatus = async (req, res) => {
    try {
        // Check if the current user is admin
        const currentUser = await User.findById(req.user.id);
        if (!currentUser || currentUser.role !== 'admin') {
            return res.status(403).json({
                message: "Access denied. Only admins can change user status.",
                success: false
            });
        }

        const { userId } = req.params;
        const { isActive } = req.body;

        // Prevent admin from deactivating themselves
        if (userId === req.user.id) {
            return res.status(400).json({
                message: "You cannot change your own status",
                success: false
            });
        }

        // Check if user exists
        const userToUpdate = await User.findById(userId);
        if (!userToUpdate) {
            return res.status(404).json({
                message: "User not found",
                success: false
            });
        }

        // Update user status
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { isActive },
            { new: true }
        ).select('-password');

        return res.status(200).json({
            message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
            success: true,
            user: updatedUser
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            success: false,
            error: error.message
        });
    }
}

