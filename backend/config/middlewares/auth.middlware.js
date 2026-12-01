import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

export const protect = async (req, res, next) => {
  try {
    let token;
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) token = header.split(' ')[1];
    else if (req.cookies?.token) token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
    }
    if ((decoded.authVersion || 0) !== (user.authVersion || 0)) {
      return res.status(401).json({ success: false, message: 'Your session has expired. Please sign in again.' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated' });
    }

    req.user = user;
    next();
  } catch (error) {
    const message =
      error.name === 'TokenExpiredError'
        ? 'Session expired, please log in again'
        : error.name === 'JsonWebTokenError'
          ? 'Invalid token'
          : 'Authentication failed';
    if (!['TokenExpiredError', 'JsonWebTokenError'].includes(error.name)) {
      console.error('Auth middleware error:', error.message);
    }
    return res.status(401).json({ success: false, message });
  }
};

// Restricts a route to the given roles, e.g. authorize('admin')
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to do this' });
    }
    next();
  };
