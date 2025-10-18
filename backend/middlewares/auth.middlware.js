import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

export const protect = async (req, res, next) => {
    let token;
    try {
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
            
            if(!token) {
                return res.status(401).json({ message: 'Not authorized, no token', success: false });
            }
            
            if (!process.env.JWT_SECRET) {
                console.error('JWT_SECRET not defined');
                return res.status(500).json({ message: 'Server configuration error', success: false });
            }
            
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = await User.findById(decoded.id).select('-password');
            
            if (!req.user) {
                return res.status(401).json({ message: 'Not authorized, user not found', success: false });
            }
            
            next();
        } else {
            return res.status(401).json({ message: 'Not authorized, no token provided', success: false });
        }

    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ message: 'Invalid token', success: false });
        } else if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token expired', success: false });
        } else {
            console.error('Auth middleware error:', error.message);
            return res.status(401).json({ message: 'Authentication failed', success: false });
        }
    }   
};
