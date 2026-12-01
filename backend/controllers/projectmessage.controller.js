import { randomBytes } from 'crypto';
import ProjectMessage from '../models/projectmessage.model.js';
import { loadProject } from '../utils/access.js';

export const getProjectMessages = async (req, res) => {
  await loadProject(req.params.projectId, req.user);
  const messages = await ProjectMessage.find({ projectId: req.params.projectId })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('senderId', 'name email role');
  return res.status(200).json({ success: true, messages: messages.reverse() });
};

export const createProjectMessage = async (req, res) => {
  await loadProject(req.params.projectId, req.user);
  const message = await ProjectMessage.create({
    projectId: req.params.projectId,
    senderId: req.user._id,
    text: req.body.text,
  });
  await message.populate('senderId', 'name email role');
  return res.status(201).json({ success: true, message });
};

export const getProjectMeetingRoom = async (req, res) => {
  const project = await loadProject(req.params.projectId, req.user);
  if (!project.meetingRoom) {
    project.meetingRoom = randomBytes(18).toString('hex');
    await project.save();
  }
  return res.status(200).json({
    success: true,
    url: `https://meet.jit.si/${project.meetingRoom}`,
  });
};
