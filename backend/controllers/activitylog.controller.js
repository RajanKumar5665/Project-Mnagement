import ActivityLog from '../models/activitylog.model.js';
import Task from '../models/task.model.js';
import { accessibleProjectIds, loadProject } from '../utils/access.js';

const populateLog = (query) =>
  query.populate('userId', 'name email').populate('taskId', 'title').populate('projectId', 'title color');

export const logActivity = async (req, res) => {
  const { action, projectId, taskId } = req.body;
  if (projectId) await loadProject(projectId, req.user);
  const activity = await ActivityLog.create({ action, userId: req.user._id, projectId, taskId });
  return res.status(201).json({ success: true, message: 'Activity logged successfully', activity });
};

export const getProjectActivityLogs = async (req, res) => {
  await loadProject(req.params.projectId, req.user);
  const logs = await populateLog(ActivityLog.find({ projectId: req.params.projectId }).sort({ createdAt: -1 }).limit(200));
  return res.status(200).json({ success: true, logs });
};

// Recent activity across all of the user's projects
export const getRecentActivity = async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const ids = await accessibleProjectIds(req.user);
  const filter = { projectId: { $in: ids } };
  // Members only see what happened on their own tasks
  if (req.user.role === 'member') {
    const myTasks = await Task.find({ assignedTo: req.user._id }).distinct('_id');
    filter.$or = [{ taskId: { $in: myTasks } }, { userId: req.user._id }];
  }
  const logs = await populateLog(ActivityLog.find(filter).sort({ createdAt: -1 }).limit(limit));
  return res.status(200).json({ success: true, logs });
};
