import Project from '../models/project.model.js';
import User from '../models/user.model.js';
import ActivityLog from '../models/activitylog.model.js';
import { HttpError } from '../middlewares/error.middleware.js';

const idOf = (v) => (v?._id ?? v)?.toString();

// Mongo filter for the projects a user can see (admins see everything)
export const projectAccessFilter = (user) =>
  user.role === 'admin' ? {} : { $or: [{ createdBy: user._id }, { members: user._id }] };

export const accessibleProjectIds = async (user) =>
  (await Project.find(projectAccessFilter(user)).select('_id')).map((p) => p._id);

export const isProjectMember = (project, user) =>
  user.role === 'admin' ||
  idOf(project.createdBy) === idOf(user._id) ||
  project.members.some((m) => idOf(m) === idOf(user._id));

// Owners, admins, and managers on the project can edit/delete it
export const canManageProject = (project, user) =>
  user.role === 'admin' ||
  idOf(project.createdBy) === idOf(user._id) ||
  (user.role === 'manager' && isProjectMember(project, user));

export const loadProject = async (projectId, user) => {
  const project = await Project.findById(projectId);
  if (!project) throw new HttpError(404, 'Project not found');
  if (!isProjectMember(project, user)) throw new HttpError(403, 'You are not a member of this project');
  return project;
};

// Activity logging must never break the request that triggered it
export const recordActivity = async (action, { user, projectId, taskId } = {}) => {
  try {
    await ActivityLog.create({ action, userId: user?._id, projectId, taskId });
  } catch (err) {
    console.error('Failed to record activity:', err.message);
  }
};

export const isTeamLead = (user) => user.role === 'admin' || user.role === 'manager';

// Whoever assigned the task, a manager on the project, or an admin can review/approve it
export const canReviewTask = (task, project, user) =>
  user.role === 'admin' || idOf(task.createdBy) === idOf(user._id) || canManageProject(project, user);

// People a user works with: themselves, people they added, and everyone in their projects
export const teamUserIds = async (user) => {
  const projects = await Project.find(projectAccessFilter(user)).select('createdBy members');
  const ids = new Set([idOf(user._id)]);
  projects.forEach((p) => {
    ids.add(idOf(p.createdBy));
    p.members.forEach((m) => ids.add(idOf(m)));
  });
  (await User.find({ createdBy: user._id }).select('_id')).forEach((u) => ids.add(idOf(u._id)));
  return [...ids];
};

// Admins manage everyone; managers manage the members they added
export const canManageUser = (target, user) =>
  user.role === 'admin' || (user.role === 'manager' && idOf(target.createdBy) === idOf(user._id) && target.role === 'member');
