import Project from '../models/project.model.js';
import Task from '../models/task.model.js';
import ActivityLog from '../models/activitylog.model.js';
import ProjectMessage from '../models/projectmessage.model.js';
import { projectAccessFilter, loadProject, canManageProject, recordActivity } from '../utils/access.js';

const populateProject = (query) =>
  query.populate('createdBy', 'name email role title').populate('members', 'name email role title');

// Keep doneAt in sync and drop empty rows coming from the form
const cleanMilestones = (list = [], previous = []) =>
  list
    .filter((m) => m.title?.trim())
    .map((m) => {
      const before = previous.find((p) => p._id?.toString() === m._id);
      return {
        ...(m._id ? { _id: m._id } : {}),
        title: m.title.trim(),
        dueDate: m.dueDate || undefined,
        done: !!m.done,
        doneAt: m.done ? before?.doneAt || new Date() : undefined,
      };
    });

// Adds { taskStats: { total, done, inProgress, review, pending, overdue } } to each project
const withStats = async (projects) => {
  const ids = projects.map((p) => p._id);
  const now = new Date();
  now.setHours(0, 0, 0, 0); // a task due today isn't overdue yet
  const stats = await Task.aggregate([
    { $match: { projectId: { $in: ids } } },
    {
      $group: {
        _id: '$projectId',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
        review: { $sum: { $cond: [{ $eq: ['$status', 'review'] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        overdue: {
          $sum: { $cond: [{ $and: [{ $ne: ['$status', 'done'] }, { $lt: ['$deadline', now] }, { $gt: ['$deadline', null] }] }, 1, 0] },
        },
      },
    },
  ]);
  const map = Object.fromEntries(stats.map((s) => [s._id.toString(), s]));
  return projects.map((p) => {
    const s = map[p._id.toString()] || {};
    return {
      ...p.toObject(),
      taskStats: { total: s.total || 0, done: s.done || 0, inProgress: s.inProgress || 0, review: s.review || 0, pending: s.pending || 0, overdue: s.overdue || 0 },
    };
  });
};

const uniqueIds = (ids = []) => [...new Set(ids.map(String))];

export const createProject = async (req, res) => {
  const { title, description, members, deadline, startDate, milestones, status, color } = req.body;
  const project = await Project.create({
    title,
    description,
    createdBy: req.user._id,
    members: uniqueIds(members).filter((id) => id !== req.user._id.toString()),
    deadline: deadline || undefined,
    startDate: startDate || new Date(),
    milestones: cleanMilestones(milestones),
    status,
    color,
  });
  await recordActivity(`created project "${project.title}"`, { user: req.user, projectId: project._id });
  const [result] = await withStats([await populateProject(Project.findById(project._id))]);
  return res.status(201).json({ success: true, message: 'Project created successfully', project: result });
};

export const getUserProjects = async (req, res) => {
  const projects = await populateProject(Project.find(projectAccessFilter(req.user)).sort({ updatedAt: -1 }));
  return res.status(200).json({ success: true, projects: await withStats(projects) });
};

export const getProjectById = async (req, res) => {
  await loadProject(req.params.projectId, req.user);
  const [project] = await withStats([await populateProject(Project.findById(req.params.projectId))]);
  return res.status(200).json({ success: true, project });
};

export const updateProject = async (req, res) => {
  const project = await loadProject(req.params.projectId, req.user);
  if (!canManageProject(project, req.user)) {
    return res.status(403).json({ success: false, message: 'Only the project owner, a manager or an admin can edit this project' });
  }
  const { title, description, members, deadline, startDate, milestones, status, color } = req.body;
  const prevStatus = project.status;
  const prevDeadline = project.deadline?.toISOString();
  const doneBefore = project.milestones.filter((m) => m.done).map((m) => m._id.toString());
  if (title !== undefined) project.title = title;
  if (description !== undefined) project.description = description;
  if (members !== undefined) project.members = uniqueIds(members).filter((id) => id !== project.createdBy.toString());
  if (deadline !== undefined) project.deadline = deadline || undefined;
  if (startDate !== undefined) project.startDate = startDate || undefined;
  if (milestones !== undefined) project.milestones = cleanMilestones(milestones, project.milestones);
  if (status !== undefined) project.status = status;
  if (color !== undefined) project.color = color;
  await project.save();

  const newlyDone = project.milestones.filter((m) => m.done && !doneBefore.includes(m._id.toString()));
  let action = `updated project "${project.title}"`;
  if (status && status !== prevStatus) action = `changed project status to "${status}"`;
  else if (newlyDone.length) action = `completed milestone "${newlyDone[0].title}"`;
  else if (milestones !== undefined) action = 'updated the project timeline';
  else if (project.deadline?.toISOString() !== prevDeadline) action = 'changed the project deadline';
  await recordActivity(action, { user: req.user, projectId: project._id });
  const [result] = await withStats([await populateProject(Project.findById(project._id))]);
  return res.status(200).json({ success: true, message: 'Project updated successfully', project: result });
};

export const deleteProjectById = async (req, res) => {
  const project = await loadProject(req.params.projectId, req.user);
  if (req.user.role !== 'admin' && project.createdBy.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Only the project owner or an admin can delete this project' });
  }
  await Task.deleteMany({ projectId: project._id });
  await ActivityLog.deleteMany({ projectId: project._id });
  await ProjectMessage.deleteMany({ projectId: project._id });
  await project.deleteOne();
  return res.status(200).json({ success: true, message: 'Project deleted successfully' });
};
