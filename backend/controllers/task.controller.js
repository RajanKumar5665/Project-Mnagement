import Task from '../models/task.model.js';
import Project from '../models/project.model.js';
import User from '../models/user.model.js';
import { HttpError } from '../middlewares/error.middleware.js';
import {
  accessibleProjectIds,
  loadProject,
  canManageProject,
  canReviewTask,
  isProjectMember,
  recordActivity,
} from '../utils/access.js';

/*
 * Workflow
 *   Team leader creates a task and assigns it        -> pending ("To do")
 *   Member starts it                                  -> in-progress
 *   Member submits it                                 -> review
 *   Team leader approves                              -> done
 *   Team leader requests changes (with a note)        -> in-progress (note shown to member)
 *
 * Members only see and update tasks assigned to them, and can't mark a task done themselves.
 */

const populateTask = (query) =>
  query
    .populate('assignedTo', 'name email role')
    .populate('createdBy', 'name email title')
    .populate('reviewedBy', 'name email title')
    .populate('projectId', 'title color status')
    .populate('comments.createdBy', 'name email');

const isMemberRole = (user) => user.role === 'member';
const isAssignee = (task, user) => task.assignedTo?.toString() === user._id.toString();

const loadTask = async (taskId, user) => {
  const task = await Task.findById(taskId);
  if (!task) throw new HttpError(404, 'Task not found');
  const project = await loadProject(task.projectId, user);
  if (isMemberRole(user) && !isAssignee(task, user)) throw new HttpError(403, 'This task is assigned to someone else');
  return { task, project };
};

// Assignees must belong to the project; add them automatically if they don't yet
const ensureAssignee = async (project, assigneeId) => {
  const assignee = await User.findById(assigneeId).select('_id isActive');
  if (!assignee || !assignee.isActive) throw new HttpError(400, 'Assigned user does not exist or is inactive');
  if (!isProjectMember(project, { _id: assignee._id, role: 'member' })) {
    project.members.push(assignee._id);
    await project.save();
  }
};

const STATUS_LABEL = { pending: 'To do', 'in-progress': 'In progress', review: 'In review', done: 'Done' };
const ACTIVITY = {
  'in-progress': (t) => `started "${t.title}"`,
  review: (t) => `submitted "${t.title}" for review`,
  done: (t) => `marked "${t.title}" as done`,
  pending: (t) => `moved "${t.title}" to To do`,
};

export const createTask = async (req, res) => {
  const { title, description, assignedTo, projectId, status, priority, deadline } = req.body;
  const project = await loadProject(projectId, req.user);
  if (!canManageProject(project, req.user)) {
    return res.status(403).json({ success: false, message: 'Only the team leader can create tasks in this project' });
  }
  const assignee = assignedTo || req.user._id;
  await ensureAssignee(project, assignee);

  const task = await Task.create({
    title,
    description,
    assignedTo: assignee,
    projectId,
    createdBy: req.user._id,
    status,
    priority,
    deadline: deadline || undefined,
  });
  await Project.updateOne({ _id: projectId }, { $addToSet: { tasks: task._id } });
  const assigneeName = (await User.findById(assignee).select('name'))?.name;
  await recordActivity(`assigned "${task.title}" to ${assigneeName}`, { user: req.user, projectId, taskId: task._id });

  return res.status(201).json({ success: true, message: 'Task created successfully', task: await populateTask(Task.findById(task._id)) });
};

// Tasks across every project the user can see (members: only their own).
// Optional filters: projectId, status, priority, assignedTo=me|<id>, createdBy=me|<id>
export const getAllTasks = async (req, res) => {
  const ids = await accessibleProjectIds(req.user);
  const filter = { projectId: { $in: ids } };
  const { projectId, status, priority, assignedTo, createdBy } = req.query;
  if (projectId) filter.projectId = ids.some((id) => id.toString() === projectId) ? projectId : null;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignedTo) filter.assignedTo = assignedTo === 'me' ? req.user._id : assignedTo;
  if (createdBy) filter.createdBy = createdBy === 'me' ? req.user._id : createdBy;
  if (isMemberRole(req.user)) filter.assignedTo = req.user._id;

  const tasks = await populateTask(Task.find(filter).sort({ createdAt: -1 }));
  return res.status(200).json({ success: true, tasks });
};

export const getProjectTasks = async (req, res) => {
  await loadProject(req.params.projectId, req.user);
  const filter = { projectId: req.params.projectId };
  if (isMemberRole(req.user)) filter.assignedTo = req.user._id;
  const tasks = await populateTask(Task.find(filter).sort({ createdAt: -1 }));
  return res.status(200).json({ success: true, tasks });
};

export const getMyTasks = async (req, res) => {
  const tasks = await populateTask(Task.find({ assignedTo: req.user._id }).sort({ deadline: 1, createdAt: -1 }));
  return res.status(200).json({ success: true, tasks });
};

export const getTaskById = async (req, res) => {
  await loadTask(req.params.taskId, req.user);
  return res.status(200).json({ success: true, task: await populateTask(Task.findById(req.params.taskId)) });
};

export const updateTaskStatus = async (req, res) => {
  const { task, project } = await loadTask(req.params.taskId, req.user);
  const { status } = req.body;
  const reviewer = canReviewTask(task, project, req.user);

  if (!reviewer) {
    if (!isAssignee(task, req.user)) {
      return res.status(403).json({ success: false, message: 'Only the assignee can update this task' });
    }
    if (status === 'done') {
      return res.status(403).json({ success: false, message: 'Submit the task for review - your team leader will approve it' });
    }
    if (task.status === 'done') {
      return res.status(403).json({ success: false, message: 'This task was already approved' });
    }
  }

  if (task.status !== status) {
    task.status = status;
    if (status === 'review') task.submittedAt = new Date();
    if (status === 'done' && reviewer) {
      task.reviewedBy = req.user._id;
      task.reviewedAt = new Date();
      task.reviewNote = '';
    }
    await task.save();
    await recordActivity(ACTIVITY[status](task), { user: req.user, projectId: task.projectId, taskId: task._id });
  }
  return res.status(200).json({ success: true, message: `Moved to ${STATUS_LABEL[status]}`, task: await populateTask(Task.findById(task._id)) });
};

// Team leader's decision on submitted work: approve -> done, changes -> back to in-progress with a note
export const reviewTask = async (req, res) => {
  const { task, project } = await loadTask(req.params.taskId, req.user);
  if (!canReviewTask(task, project, req.user)) {
    return res.status(403).json({ success: false, message: 'Only the team leader who assigned this task can review it' });
  }
  const { decision, note = '' } = req.body;
  if (decision === 'changes' && !note.trim()) {
    return res.status(400).json({ success: false, message: 'Tell them what needs to change' });
  }

  task.reviewedBy = req.user._id;
  task.reviewedAt = new Date();
  if (decision === 'approve') {
    task.status = 'done';
    task.reviewNote = '';
    if (note.trim()) task.comments.push({ text: note.trim(), createdBy: req.user._id });
  } else {
    task.status = 'in-progress';
    task.reviewNote = note.trim();
    task.comments.push({ text: `Changes requested: ${note.trim()}`, createdBy: req.user._id });
  }
  await task.save();
  await recordActivity(decision === 'approve' ? `approved "${task.title}"` : `requested changes on "${task.title}"`, {
    user: req.user,
    projectId: task.projectId,
    taskId: task._id,
  });
  return res.status(200).json({
    success: true,
    message: decision === 'approve' ? 'Task approved' : 'Sent back with your feedback',
    task: await populateTask(Task.findById(task._id)),
  });
};

// Full edit (title, assignee, deadline...) is for the team leader
export const updateTask = async (req, res) => {
  const { task, project } = await loadTask(req.params.taskId, req.user);
  if (!canReviewTask(task, project, req.user)) {
    return res.status(403).json({ success: false, message: 'Only the team leader can edit this task' });
  }
  const { title, description, assignedTo, status, priority, deadline } = req.body;
  const statusChanged = status !== undefined && status !== task.status;

  if (assignedTo !== undefined && assignedTo !== task.assignedTo.toString()) {
    await ensureAssignee(project, assignedTo);
    task.assignedTo = assignedTo;
  }
  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = priority;
  if (deadline !== undefined) task.deadline = deadline || undefined;
  await task.save();

  await recordActivity(statusChanged ? ACTIVITY[status](task) : `updated task "${task.title}"`, {
    user: req.user,
    projectId: task.projectId,
    taskId: task._id,
  });
  return res.status(200).json({ success: true, message: 'Task updated successfully', task: await populateTask(Task.findById(task._id)) });
};

export const deleteTask = async (req, res) => {
  const { task, project } = await loadTask(req.params.taskId, req.user);
  if (!canReviewTask(task, project, req.user)) {
    return res.status(403).json({ success: false, message: 'Only the team leader can delete this task' });
  }
  await task.deleteOne();
  await Project.updateOne({ _id: task.projectId }, { $pull: { tasks: task._id } });
  await recordActivity(`deleted task "${task.title}"`, { user: req.user, projectId: task.projectId });
  return res.status(200).json({ success: true, message: 'Task deleted successfully' });
};

export const addCommentToTask = async (req, res) => {
  const { task } = await loadTask(req.params.taskId, req.user);
  task.comments.push({ text: req.body.text, createdBy: req.user._id });
  await task.save();
  await recordActivity(`commented on "${task.title}"`, { user: req.user, projectId: task.projectId, taskId: task._id });
  return res.status(201).json({ success: true, message: 'Comment added', task: await populateTask(Task.findById(task._id)) });
};

export const deleteComment = async (req, res) => {
  const { task, project } = await loadTask(req.params.taskId, req.user);
  const comment = task.comments.id(req.params.commentId);
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
  if (comment.createdBy?.toString() !== req.user._id.toString() && !canManageProject(project, req.user)) {
    return res.status(403).json({ success: false, message: 'You can only delete your own comments' });
  }
  comment.deleteOne();
  await task.save();
  return res.status(200).json({ success: true, message: 'Comment deleted', task: await populateTask(Task.findById(task._id)) });
};
