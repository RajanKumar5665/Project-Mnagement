import User from '../models/user.model.js';
import Task from '../models/task.model.js';
import Project from '../models/project.model.js';
import { teamUserIds, canManageUser, loadProject, canManageProject, recordActivity } from '../utils/access.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 24 * 60 * 60 * 1000,
});

const sendAuth = (res, status, user, message) => {
  const token = jwt.sign({ id: user._id, authVersion: user.authVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '1d').trim(),
  });
  res.cookie('token', token, cookieOptions());
  const { password, ...safeUser } = user.toObject();
  return res.status(status).json({ success: true, message, user: safeUser, token });
};

// Public sign-up is for team leaders: the very first account becomes the admin, later
// sign-ups become managers. Team members get their accounts from their team leader.
export const userRegister = async (req, res) => {
  const { name, email, password, title } = req.body;
  if (await User.findOne({ email })) {
    return res.status(400).json({ success: false, message: 'An account with this email already exists' });
  }
  const isFirstUser = (await User.estimatedDocumentCount()) === 0;
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role: isFirstUser ? 'admin' : 'manager',
    title: title?.trim() || 'Team Leader',
    lastLogin: new Date(),
  });
  return sendAuth(res, 201, user, 'Account created successfully');
};

export const userLogin = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(400).json({ success: false, message: 'Invalid email or password' });
  }
  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact an admin.' });
  }
  user.lastLogin = new Date();
  await user.save();
  return sendAuth(res, 200, user, 'Logged in successfully');
};

export const userLogout = (req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie('token', { ...opts, path: '/' });
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
};

export const requestPasswordReset = async (req, res) => {
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS;
  const sender = process.env.SMTP_FROM?.trim() || smtpUser;
  if (!smtpHost || !sender || !Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535 || (smtpUser && !smtpPass)) {
    return res.status(503).json({ success: false, message: 'Password reset email is not configured. Please contact the administrator.' });
  }

  const user = await User.findOne({ email: req.body.email });
  const message = 'If an account exists for this email, a password reset link has been sent.';
  if (!user || !user.isActive) return res.status(200).json({ success: true, message });

  const token = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const appUrl = (process.env.APP_URL || process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
  const resetUrl = `${appUrl}/reset-password/${token}`;
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    ...(smtpUser ? { auth: { user: smtpUser, pass: smtpPass } } : {}),
  });

  try {
    await transporter.sendMail({
      from: sender,
      to: user.email,
      subject: 'Reset your TaskFlow password',
      text: `We received a request to reset your TaskFlow password.\n\nUse this link within 30 minutes:\n${resetUrl}\n\nIf you did not request a reset, you can ignore this email.`,
    });
  } catch (error) {
    await User.updateOne(
      { _id: user._id, resetPasswordToken: hashedToken },
      { $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 } }
    );
    console.error('Failed to send password reset email:', error.message);
    return res.status(503).json({ success: false, message: 'Unable to send the reset email right now. Please try again later.' });
  }

  return res.status(200).json({ success: true, message });
};

export const resetPassword = async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user || !user.isActive) {
    return res.status(400).json({ success: false, message: 'This password reset link is invalid or has expired.' });
  }

  user.password = await bcrypt.hash(req.body.password, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.authVersion += 1;
  await user.save();
  return res.status(200).json({ success: true, message: 'Password reset successfully. You can now sign in.' });
};

export const getCurrentUser = async (req, res) => {
  return res.status(200).json({ success: true, user: req.user });
};

export const updateProfile = async (req, res) => {
  const { name, email } = req.body;
  // Leaders choose their own title (Team Leader, Pod Leader, Manager...); members can't
  const title = req.user.role === 'member' ? undefined : req.body.title?.trim();
  if (email && email !== req.user.email && (await User.findOne({ email }))) {
    return res.status(400).json({ success: false, message: 'That email is already in use' });
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { ...(name && { name }), ...(email && { email }), ...(title && { title }) },
    { new: true, runValidators: true }
  ).select('-password');
  return res.status(200).json({ success: true, message: 'Profile updated', user });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+resetPasswordToken +resetPasswordExpires');
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }
  user.password = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  return res.status(200).json({ success: true, message: 'Password changed successfully' });
};

// People this user can assign work to / add to projects: their team
export const getDirectory = async (req, res) => {
  const filter = { isActive: true };
  if (req.user.role !== 'admin') filter._id = { $in: await teamUserIds(req.user) };
  const users = await User.find(filter).select('name email role title createdBy').sort({ name: 1 });
  return res.status(200).json({ success: true, users });
};

// ---- Team management (admins: everyone, managers: their own team) ----

export const getAllUsers = async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { _id: { $in: await teamUserIds(req.user) } };
  const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).lean();
  const counts = await Task.aggregate([
    { $match: { assignedTo: { $in: users.map((u) => u._id) } } },
    {
      $group: {
        _id: '$assignedTo',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        review: { $sum: { $cond: [{ $eq: ['$status', 'review'] }, 1, 0] } },
      },
    },
  ]);
  const byUser = Object.fromEntries(counts.map((c) => [c._id?.toString(), c]));
  return res.status(200).json({
    success: true,
    users: users.map((u) => ({
      ...u,
      taskCount: byUser[u._id.toString()]?.total || 0,
      completedCount: byUser[u._id.toString()]?.done || 0,
      reviewCount: byUser[u._id.toString()]?.review || 0,
    })),
  });
};

// Team leaders add their members. Optional projectId adds the new member to that project.
// If no password is given, a temporary one is generated and returned once so it can be shared.
export const createUser = async (req, res) => {
  const { name, email, role, projectId } = req.body;
  if (await User.findOne({ email })) {
    return res.status(400).json({ success: false, message: 'A user with this email already exists' });
  }
  let project = null;
  if (projectId) {
    project = await loadProject(projectId, req.user);
    if (!canManageProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Only the team leader can add members to this project' });
    }
  }
  const password = req.body.password || crypto.randomBytes(6).toString('base64url');
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    role: req.user.role === 'admin' ? role || 'member' : 'member',
    createdBy: req.user._id,
  });
  if (project) {
    project.members.addToSet(user._id);
    await project.save();
    await recordActivity(`added ${user.name} to the team`, { user: req.user, projectId: project._id });
  }
  const { password: _pw, ...safeUser } = user.toObject();
  return res.status(201).json({
    success: true,
    message: 'Member added',
    user: safeUser,
    ...(req.body.password ? {} : { tempPassword: password }),
  });
};

const loadManagedUser = async (req, res) => {
  const target = await User.findById(req.params.userId);
  if (!target) {
    res.status(404).json({ success: false, message: 'User not found' });
    return null;
  }
  if (!canManageUser(target, req.user)) {
    res.status(403).json({ success: false, message: 'You can only manage members you added' });
    return null;
  }
  return target;
};

export const updateUser = async (req, res) => {
  const target = await loadManagedUser(req, res);
  if (!target) return;
  const { name, email } = req.body;
  const role = req.user.role === 'admin' ? req.body.role : undefined;

  if (email && email !== target.email && (await User.findOne({ email }))) {
    return res.status(400).json({ success: false, message: 'Email is already in use by another user' });
  }
  if (role && role !== 'admin' && target._id.equals(req.user._id)) {
    return res.status(400).json({ success: false, message: 'You cannot remove your own admin role' });
  }

  Object.assign(target, { ...(name && { name }), ...(email && { email }), ...(role && { role }) });
  await target.save();
  const { password, ...safeUser } = target.toObject();
  return res.status(200).json({ success: true, message: 'Member updated', user: safeUser });
};

export const deleteUser = async (req, res) => {
  if (req.params.userId === req.user._id.toString()) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
  }
  const target = await loadManagedUser(req, res);
  if (!target) return;
  await target.deleteOne();
  await Project.updateMany({ members: target._id }, { $pull: { members: target._id } });
  return res.status(200).json({ success: true, message: 'Member removed' });
};

export const toggleUserStatus = async (req, res) => {
  if (req.params.userId === req.user._id.toString()) {
    return res.status(400).json({ success: false, message: 'You cannot change your own status' });
  }
  const target = await loadManagedUser(req, res);
  if (!target) return;
  target.isActive = req.body.isActive;
  await target.save();
  const { password, ...safeUser } = target.toObject();
  return res.status(200).json({
    success: true,
    message: `${target.name} ${target.isActive ? 'activated' : 'deactivated'}`,
    user: safeUser,
  });
};
